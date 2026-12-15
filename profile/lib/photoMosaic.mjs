import sharp from 'sharp';

/**
 * Loads the configured avatar photo, crops cleanly around the subject, resizes to 40x40,
 * suppresses uniform outer background pixels into shade 0 (empty squares), and quantizes
 * foreground luminance into 7 tonal levels (1..7).
 */
export async function buildPhotoMosaic(imagePath, cropOptions = {}) {
  const meta = await sharp(imagePath).metadata();
  const width = meta.width || 400;
  const height = meta.height || 400;

  let pipeline = sharp(imagePath).rotate();

  if (cropOptions.focus === 'appa') {
    // Frame Appa & Aang + mountains prominently from the 16:9 landscape artwork
    const squareSize = Math.round(Math.min(width, height) * 0.68);
    const left = Math.max(0, Math.min(width - squareSize, Math.round(width * 0.36)));
    const top = Math.max(0, Math.min(height - squareSize, Math.round(height * 0.44)));
    pipeline = pipeline.extract({ left, top, width: squareSize, height: squareSize });
  } else {
    // Portrait crop centered slightly upward to capture head, eyes, and collar cleanly
    const size = Math.min(width, height);
    const left = Math.round((width - size) / 2);
    const top = Math.max(0, Math.min(height - size, Math.round((height - size) * 0.45)));
    pipeline = pipeline.extract({ left, top, width: size, height: size });
  }

  const { data } = await pipeline
    .resize(40, 40, { fit: 'cover' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const GRID = 40;
  const pixels = Array.from({ length: GRID }, (_, r) =>
    Array.from({ length: GRID }, (_, c) => {
      const idx = (r * GRID + c) * 3;
      const red = data[idx];
      const green = data[idx + 1];
      const blue = data[idx + 2];
      const lum = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
      return { r: red, g: green, b: blue, lum };
    })
  );

  // Connected-component background detection starting from top/left/right border pixels
  // so interior face/fur highlights are never erased.
  const isBg = Array.from({ length: GRID }, () => Array(GRID).fill(false));
  if (cropOptions.backgroundRemoval !== false) {
    const borderSamples = [];
    for (let c = 0; c < GRID; c += 1) {
      borderSamples.push(pixels[0][c]);
    }
    for (let r = 1; r < Math.floor(GRID * 0.7); r += 1) {
      borderSamples.push(pixels[r][0], pixels[r][GRID - 1]);
    }

    const avgBg = borderSamples.reduce(
      (acc, p) => ({ r: acc.r + p.r, g: acc.g + p.g, b: acc.b + p.b }),
      { r: 0, g: 0, b: 0 }
    );
    avgBg.r /= borderSamples.length;
    avgBg.g /= borderSamples.length;
    avgBg.b /= borderSamples.length;

    const colorDist = (a, b) =>
      Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b);

    const queue = [];
    const enqueue = (r, c, parent = avgBg) => {
      if (r < 0 || r >= GRID || c < 0 || c >= GRID || isBg[r][c]) return;
      const p = pixels[r][c];
      const distAvg = colorDist(p, avgBg);
      const distParent = colorDist(p, parent);
      const maxDist = cropOptions.focus === 'appa' ? 42 : 76;
      const minLum = cropOptions.focus === 'appa' ? 120 : 90;
      const outsideCenterSubject =
        cropOptions.focus === 'appa' ? r < 14 || c < 6 || c > 35 : r < 10 || c < 9 || c > 31;
      // Flood smooth outer sky/bokeh regions without cutting into inner face or Appa fur
      if ((distAvg <= maxDist || (outsideCenterSubject && distParent <= 26)) && p.lum > minLum) {
        isBg[r][c] = true;
        queue.push([r, c]);
      }
    };

    for (let c = 0; c < GRID; c += 1) enqueue(0, c);
    for (let r = 0; r < Math.floor(GRID * 0.72); r += 1) {
      enqueue(r, 0);
      enqueue(r, GRID - 1);
    }

    while (queue.length > 0) {
      const [r, c] = queue.shift();
      const cur = pixels[r][c];
      enqueue(r - 1, c, cur);
      enqueue(r + 1, c, cur);
      enqueue(r, c - 1, cur);
      enqueue(r, c + 1, cur);
    }
  }

  // Gather foreground luminances for percentile contrast stretching
  const fgLums = [];
  for (let r = 0; r < GRID; r += 1) {
    for (let c = 0; c < GRID; c += 1) {
      if (!isBg[r][c]) fgLums.push(pixels[r][c].lum);
    }
  }
  fgLums.sort((a, b) => a - b);
  const lowLum = fgLums[Math.floor(fgLums.length * 0.04)] ?? 0;
  const highLum = fgLums[Math.floor(fgLums.length * 0.96)] ?? 255;
  const span = Math.max(1, highLum - lowLum);

  // Return 40x40 matrix: 0 = empty background square, 1..7 = darkest..brightest tonal bin
  return Array.from({ length: GRID }, (_, r) =>
    Array.from({ length: GRID }, (_, c) => {
      if (isBg[r][c]) return 0;
      const norm = Math.max(0, Math.min(1, (pixels[r][c].lum - lowLum) / span));
      // 1 (darkest pixel) .. 7 (brightest pixel)
      return Math.min(7, Math.max(1, Math.floor(norm * 6.999) + 1));
    })
  );
}
