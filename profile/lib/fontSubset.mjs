import fs from 'node:fs';
import { createRequire } from 'node:module';
import subsetFont from 'subset-font';

const require = createRequire(import.meta.url);

const FONT_SOURCES = {
  orbitron700: fs.readFileSync(
    require.resolve('@fontsource/orbitron/files/orbitron-latin-700-normal.woff2')
  ),
  orbitron800: fs.readFileSync(
    require.resolve('@fontsource/orbitron/files/orbitron-latin-800-normal.woff2')
  ),
  mono400: fs.readFileSync(
    require.resolve('@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2')
  ),
  mono700: fs.readFileSync(
    require.resolve('@fontsource/jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff2')
  ),
  sans400: fs.readFileSync(
    require.resolve('@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-400-normal.woff2')
  ),
  sans600: fs.readFileSync(
    require.resolve('@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-600-normal.woff2')
  ),
};

const BASE_GLYPHS =
  ' 0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz.:,;/\\-_()[]{}•→↗✓❯&+#@%!?\'\"~=|';

function toDataUriCss(family, weight, buf) {
  return `
    @font-face {
      font-family: '${family}';
      font-style: normal;
      font-weight: ${weight};
      src: url("data:font/woff2;base64,${Buffer.from(buf).toString('base64')}") format('woff2');
    }
  `;
}

/**
 * Subsets the exact portfolio font families (Orbitron, JetBrains Mono, Plus Jakarta Sans)
 * to only the unique glyphs rendered in each SVG card and returns @font-face CSS.
 */
export async function buildEmbeddedFontCss(cardText, families = ['orbitron', 'mono', 'sans']) {
  const uniqueChars = [...new Set(String(cardText || '') + BASE_GLYPHS)].join('');
  const wanted = new Set(families);
  const jobs = [];

  if (wanted.has('orbitron')) {
    jobs.push(
      subsetFont(FONT_SOURCES.orbitron700, uniqueChars, { targetFormat: 'woff2' }).then((b) =>
        toDataUriCss('Orbitron', 700, b)
      ),
      subsetFont(FONT_SOURCES.orbitron800, uniqueChars, { targetFormat: 'woff2' }).then((b) =>
        toDataUriCss('Orbitron', 800, b)
      )
    );
  }

  if (wanted.has('mono')) {
    jobs.push(
      subsetFont(FONT_SOURCES.mono400, uniqueChars, { targetFormat: 'woff2' }).then((b) =>
        toDataUriCss('JetBrains Mono', 400, b)
      ),
      subsetFont(FONT_SOURCES.mono700, uniqueChars, { targetFormat: 'woff2' }).then((b) =>
        toDataUriCss('JetBrains Mono', 700, b)
      )
    );
  }

  if (wanted.has('sans')) {
    jobs.push(
      subsetFont(FONT_SOURCES.sans400, uniqueChars, { targetFormat: 'woff2' }).then((b) =>
        toDataUriCss('Plus Jakarta Sans', 400, b)
      ),
      subsetFont(FONT_SOURCES.sans600, uniqueChars, { targetFormat: 'woff2' }).then((b) =>
        toDataUriCss('Plus Jakarta Sans', 600, b)
      )
    );
  }

  const chunks = await Promise.all(jobs);
  return chunks.join('\n');
}
