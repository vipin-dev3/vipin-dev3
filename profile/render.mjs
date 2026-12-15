/**
 * Animated SVG Profile Card Renderer & README Generator.
 * Pure Node.js ES module (no framework). Generates light & dark SVGs for all 9 profile sections,
 * embeds subsetted JetBrains Mono WOFF2 base64 fonts per card, validates every SVG,
 * writes README.md with <picture> prefers-color-scheme tags, and builds a local preview.html.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getPalette } from './lib/palette.mjs';
import { buildPhotoMosaic } from './lib/photoMosaic.mjs';
import { buildPixelTextGrid } from './lib/pixelFont.mjs';
import { buildEmbeddedFontCss } from './lib/fontSubset.mjs';
import { renderIconSvg } from './lib/icons.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

function parseArgs(argv) {
  const args = {
    config: path.join(__dirname, 'config.json'),
    outDir: path.join(__dirname, 'cards'),
    readmePath: path.join(ROOT_DIR, 'README.md'),
    previewPath: path.join(__dirname, 'preview.html'),
    cardRelPrefix: 'profile/cards',
  };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--config' && argv[i + 1]) args.config = path.resolve(argv[++i]);
    else if (argv[i] === '--out' && argv[i + 1]) args.outDir = path.resolve(argv[++i]);
    else if (argv[i] === '--readme' && argv[i + 1]) args.readmePath = path.resolve(argv[++i]);
    else if (argv[i] === '--preview' && argv[i + 1]) args.previewPath = path.resolve(argv[++i]);
    else if (argv[i] === '--prefix' && argv[i + 1]) args.cardRelPrefix = argv[++i];
  }
  return args;
}

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function shortHash(text) {
  return crypto.createHash('sha256').update(String(text)).digest('hex').slice(0, 7);
}

function seededUnit(seed) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function wrapText(text, maxChars = 42, maxLines = 2) {
  const words = String(text || '').trim().split(/\s+/);
  const lines = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) {
    const last = lines[maxLines - 1];
    lines[maxLines - 1] = last.length > maxChars - 3 ? `${last.slice(0, maxChars - 3)}...` : `${last}...`;
  }
  return lines;
}

function formatShortDate(isoDate) {
  if (!isoDate) return 'N/A';
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

function buildSampleGithubData(username) {
  const totalWeeks = 53;
  const start = new Date(Date.UTC(2025, 11, 14));
  const weeks = [];
  let total = 0;

  for (let w = 0; w < totalWeeks; w += 1) {
    const days = [];
    for (let d = 0; d < 7; d += 1) {
      const date = new Date(start.getTime() + (w * 7 + d) * 86400000);
      const iso = date.toISOString().slice(0, 10);
      const isStreakBand = w >= 26 && w <= 29;
      const r = seededUnit(w * 7 + d + 17);
      let count = 0;
      if (isStreakBand) count = 2 + Math.floor(r * 6);
      else if (r > 0.42) count = Math.floor((r - 0.35) * 9);
      total += count;
      const level =
        count === 0
          ? 'NONE'
          : count <= 2
            ? 'FIRST_QUARTILE'
            : count <= 4
              ? 'SECOND_QUARTILE'
              : count <= 6
                ? 'THIRD_QUARTILE'
                : 'FOURTH_QUARTILE';
      days.push({ date: iso, contributionCount: count, contributionLevel: level });
    }
    weeks.push({ contributionDays: days });
  }

  return {
    isSample: true,
    username,
    followers: 12,
    stats: {
      commits: 248,
      prs: 19,
      issues: 14,
      stars: 16,
      repos: 11,
    },
    languages: [
      { name: 'JavaScript', color: '#F7DF1E', size: 46000 },
      { name: 'Dart', color: '#00B4AB', size: 22000 },
      { name: 'TypeScript', color: '#3178C6', size: 15000 },
      { name: 'Python', color: '#3572A5', size: 11000 },
      { name: 'CSS', color: '#563D7C', size: 6000 },
    ],
    calendar: {
      totalContributions: total,
      weeks,
      longestStreak: {
        count: 28,
        start: weeks[26].contributionDays[0].date,
        end: weeks[29].contributionDays[6].date,
      },
      currentStreak: {
        count: 4,
        start: weeks[52].contributionDays[3].date,
        end: weeks[52].contributionDays[6].date,
      },
    },
  };
}

function loadGithubData(username) {
  const jsonPath = path.join(__dirname, 'data', 'github.json');
  if (!fs.existsSync(jsonPath)) {
    return buildSampleGithubData(username);
  }
  const raw = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  return { ...raw, isSample: false };
}

async function wrapSvg({ width, height, title, desc, textForFont, styles, body }) {
  const fontCss = await buildEmbeddedFontCss(textForFont);
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title desc">
  <title id="title">${esc(title)}</title>
  <desc id="desc">${esc(desc)}</desc>
  <style>
    ${fontCss}
    svg {
      font-family: 'JetBrains Mono', monospace;
    }
    .mono {
      font-family: 'JetBrains Mono', monospace;
    }
    ${styles}
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation: none !important;
        transition: none !important;
      }
    }
  </style>
  ${body}
</svg>`;

  validateSvg(svg, title);
  return svg;
}

function validateSvg(svg, label) {
  if (!svg.includes('<svg') || !svg.trim().endsWith('</svg>')) {
    throw new Error(`Invalid SVG structure for ${label}`);
  }
  if (/<script/i.test(svg)) {
    throw new Error(`Disallowed <script> found in ${label}`);
  }
  if (/url\((['"])?https?:/i.test(svg)) {
    throw new Error(`External asset URL found in ${label}`);
  }
  if (!svg.includes('data:font/woff2;base64,')) {
    throw new Error(`Missing embedded JetBrains Mono base64 font in ${label}`);
  }
  if (!svg.includes('prefers-reduced-motion')) {
    throw new Error(`Missing prefers-reduced-motion support in ${label}`);
  }
}

function cardFrame(width, height, p, extra = '') {
  return `
    <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="16" fill="${p.cardBg}" stroke="${p.border}" stroke-width="2"/>
    ${extra}
  `;
}

function sampleBadge(x, y, p) {
  return `
    <g>
      <rect x="${x}" y="${y}" width="104" height="22" rx="6" fill="${p.badgeBg}" stroke="${p.border}" stroke-width="1"/>
      <circle cx="${x + 13}" cy="${y + 11}" r="3.5" fill="${p.accent}"/>
      <text x="${x + 23}" y="${y + 15}" font-size="10.5" font-weight="700" fill="${p.muted}">Sample data</text>
    </g>
  `;
}

// 1. HEADER CARD (1280x420)
async function renderHeaderCard(config, mosaic, mode) {
  const p = getPalette(config.accent, mode);
  const W = 1280;
  const H = 420;

  // Left: 40x40 rounded squares portrait mosaic
  const cell = 9;
  const sq = 7.4;
  const startX = 38;
  const startY = 30;
  let mosaicRects = '';

  for (let r = 0; r < 40; r += 1) {
    for (let c = 0; c < 40; c += 1) {
      const bin = mosaic[r][c];
      let fill = p.levels[0];
      let isFg = false;
      if (bin > 0) {
        isFg = true;
        // Invert tonal lookup between light and dark so portrait contrasts properly on both cards
        const shadeIdx = mode === 'light' ? 7 - bin : bin - 1;
        fill = p.photoShades[Math.max(0, Math.min(6, shadeIdx))];
      }
      const x = startX + c * cell;
      const y = startY + r * cell;
      const delay = ((r + c) * 0.022).toFixed(2);
      const cls = isFg ? 'px-fg' : 'px-bg';
      mosaicRects += `<rect class="${cls}" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="1.6" fill="${fill}" style="animation-delay:${delay}s"/>`;
    }
  }

  // Right: 5x7 pixel font name on contribution grid
  const { grid, cols, rows } = buildPixelTextGrid(config.headerName, 45, 9);
  const gStartX = 434;
  const gStartY = 82;
  const gCell = Math.min(17, Math.floor(800 / cols));
  const gSq = +(gCell - 2.6).toFixed(1);
  let nameRects = '';

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const isLit = grid[r][c];
      const seedShade = seededUnit(r * 53 + c * 17 + 5);
      const idleFill = seedShade > 0.72 ? p.levels[1] : p.levels[0];
      const x = gStartX + c * gCell;
      const y = gStartY + r * gCell;
      const delay = (c * 0.032 + r * 0.015).toFixed(2);
      if (isLit) {
        nameRects += `<rect class="name-idle" x="${x}" y="${y}" width="${gSq}" height="${gSq}" rx="2.8" fill="${idleFill}"/>`;
        nameRects += `<rect class="name-lit" x="${x}" y="${y}" width="${gSq}" height="${gSq}" rx="2.8" fill="${p.accent}" style="animation-delay:${delay}s"/>`;
      } else {
        nameRects += `<rect class="name-bg" x="${x}" y="${y}" width="${gSq}" height="${gSq}" rx="2.8" fill="${idleFill}" style="animation-delay:${(seededUnit(r * 13 + c) * 1.4).toFixed(2)}s"/>`;
      }
    }
  }

  const gridWidth = cols * gCell;
  const tagText = `● GITHUB PROFILE // @${config.username}`;
  const roleText = config.role;
  const locText = `${config.location}  •  12s LOOP`;

  const styles = `
    .px-fg, .px-bg {
      transform-box: fill-box;
      transform-origin: center;
    }
    .px-fg {
      animation: mosaicPop 12s ease-in-out infinite;
    }
    .name-lit {
      transform-box: fill-box;
      transform-origin: center;
      animation: namePulse 12s ease-in-out infinite;
    }
    .name-bg {
      animation: bgFlicker 12s ease-in-out infinite;
    }
    .sheen {
      animation: sheenSweep 12s ease-in-out infinite;
    }
    @keyframes mosaicPop {
      0%, 70% { opacity: 1; transform: scale(1); }
      75% { opacity: 0.12; transform: scale(0.45); }
      88% { opacity: 1; transform: scale(1.06); }
      93%, 100% { opacity: 1; transform: scale(1); }
    }
    @keyframes namePulse {
      0%, 70% { opacity: 1; transform: scale(1); }
      75% { opacity: 0; transform: scale(0.4); }
      88% { opacity: 1; transform: scale(1.08); }
      94%, 100% { opacity: 1; transform: scale(1); }
    }
    @keyframes bgFlicker {
      0%, 70%, 94%, 100% { opacity: 0.95; }
      75% { opacity: 0.35; }
      86% { opacity: 0.85; }
    }
    @keyframes sheenSweep {
      0%, 10% { transform: translateX(-160px); opacity: 0; }
      18% { opacity: 0.34; }
      32% { transform: translateX(${gridWidth + 140}px); opacity: 0; }
      100% { transform: translateX(${gridWidth + 140}px); opacity: 0; }
    }
  `;

  const body = `
    ${cardFrame(W, H, p)}
    <defs>
      <clipPath id="nameClip">
        <rect x="${gStartX}" y="${gStartY}" width="${gridWidth}" height="${rows * gCell}" rx="8"/>
      </clipPath>
      <linearGradient id="sheenGrad" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="${p.shine}" stop-opacity="0"/>
        <stop offset="50%" stop-color="${p.shine}" stop-opacity="0.6"/>
        <stop offset="100%" stop-color="${p.shine}" stop-opacity="0"/>
      </linearGradient>
    </defs>

    <!-- Portrait 40x40 Matrix -->
    <rect x="${startX - 8}" y="${startY - 8}" width="374" height="374" rx="12" fill="${p.tileBg}" stroke="${p.border}" stroke-width="1"/>
    ${mosaicRects}

    <!-- Top Handle Pill -->
    <rect x="${gStartX}" y="30" width="320" height="30" rx="8" fill="${p.badgeBg}" stroke="${p.border}" stroke-width="1"/>
    <text x="${gStartX + 14}" y="49" font-size="12.5" font-weight="700" fill="${p.text}">${esc(tagText)}</text>

    <!-- 5x7 Pixel Name Grid + Soft Sheen Sweep -->
    <g clip-path="url(#nameClip)">
      ${nameRects}
      <rect class="sheen" x="${gStartX}" y="${gStartY - 10}" width="120" height="${rows * gCell + 20}" fill="url(#sheenGrad)" transform="skewX(-18)"/>
    </g>

    <!-- Role & Location -->
    <text x="${gStartX}" y="278" font-size="20" font-weight="700" fill="${p.text}">${esc(roleText)}</text>
    <rect x="${gStartX}" y="298" width="800" height="2" fill="${p.border}"/>

    <g transform="translate(${gStartX}, 324)">
      <rect x="0" y="0" width="12" height="12" rx="3" fill="${p.accent}"/>
      <rect x="16" y="0" width="12" height="12" rx="3" fill="${p.levels[2]}"/>
      <rect x="32" y="0" width="12" height="12" rx="3" fill="${p.levels[1]}"/>
      <text x="58" y="11" font-size="14" font-weight="400" fill="${p.muted}">${esc(locText)}</text>
    </g>

    <rect x="${gStartX}" y="356" width="210" height="32" rx="8" fill="${p.badgeBg}" stroke="${p.border}" stroke-width="1"/>
    <text x="${gStartX + 14}" y="376" font-size="12" font-weight="700" fill="${p.accent}">STATUS: OPEN FOR ROLES</text>
  `;

  return wrapSvg({
    width: W,
    height: H,
    title: `${config.headerName} — GitHub Header Card`,
    desc: `${roleText} in ${config.location}`,
    textForFont: `${tagText}${roleText}${locText}STATUS: OPEN FOR ROLES`,
    styles,
    body,
  });
}

// 2. ABOUT CARD (git log --graph)
async function renderAboutCard(config, mode) {
  const p = getPalette(config.accent, mode);
  const W = 1280;
  const commits = config.about.slice(0, 4);
  const rowHeight = 44;
  const topPad = 68;
  const H = topPad + commits.length * rowHeight + 22;

  const lineLen = (commits.length - 1) * rowHeight;
  let commitMarkup = '';
  let allText = 'git log --graph --oneline (HEAD -> main) ';

  commits.forEach((item, idx) => {
    const hash = shortHash(item.message + item.date);
    const y = topPad + idx * rowHeight + 16;
    const isHead = idx === 0;
    const delay = (idx * 0.25).toFixed(2);
    allText += `${hash} ${item.message} ${item.date} `;

    commitMarkup += `
      <g class="commit-row" style="animation-delay:${delay}s">
        <circle cx="56" cy="${y}" r="6" fill="${isHead ? p.accent : p.cardBg}" stroke="${p.accent}" stroke-width="3"/>
        <text x="84" y="${y + 5}" font-size="14" font-weight="700" fill="${p.accent}">${hash}</text>
        ${
          isHead
            ? `<rect x="156" y="${y - 11}" width="122" height="22" rx="6" fill="${p.badgeBg}" stroke="${p.accent}" stroke-width="1"/>
               <text x="166" y="${y + 4}" font-size="12" font-weight="700" fill="${p.accent}">HEAD -> main</text>`
            : ''
        }
        <text x="${isHead ? 292 : 156}" y="${y + 5}" font-size="14.5" font-weight="${isHead ? 700 : 400}" fill="${p.text}">${esc(item.message)}</text>
        <text x="${W - 36}" y="${y + 5}" font-size="13" font-weight="400" text-anchor="end" fill="${p.muted}">${esc(item.date)}</text>
      </g>
    `;
  });

  const styles = `
    .branch-line {
      stroke-dasharray: ${lineLen};
      stroke-dashoffset: 0;
      animation: drawBranch 12s ease-in-out infinite;
    }
    .commit-row {
      animation: commitAppear 12s ease-in-out infinite;
    }
    @keyframes drawBranch {
      0%, 70% { stroke-dashoffset: 0; }
      75% { stroke-dashoffset: ${lineLen}; }
      92%, 100% { stroke-dashoffset: 0; }
    }
    @keyframes commitAppear {
      0%, 70% { opacity: 1; transform: translateX(0); }
      75% { opacity: 0; transform: translateX(-8px); }
      90%, 100% { opacity: 1; transform: translateX(0); }
    }
  `;

  const body = `
    ${cardFrame(W, H, p)}
    <rect x="24" y="18" width="10" height="10" rx="2.5" fill="${p.accent}"/>
    <text x="44" y="28" font-size="14" font-weight="700" fill="${p.text}">$ git log --graph --oneline</text>
    <text x="${W - 36}" y="28" font-size="12" text-anchor="end" fill="${p.muted}">ABOUT ME</text>
    <line x1="24" y1="46" x2="${W - 24}" y2="46" stroke="${p.border}" stroke-width="1"/>
    <line class="branch-line" x1="56" y1="${topPad + 16}" x2="56" y2="${topPad + 16 + lineLen}" stroke="${p.accent}" stroke-width="3" stroke-linecap="round"/>
    ${commitMarkup}
  `;

  return wrapSvg({
    width: W,
    height: H,
    title: 'About Me — git log',
    desc: commits.map((c) => c.message).join('; '),
    textForFont: allText,
    styles,
    body,
  });
}

// 3. STACK CARD (8 tiles per row)
async function renderStackCard(config, mode) {
  const p = getPalette(config.accent, mode);
  const W = 1280;
  const tools = config.stack.slice(0, 16);
  const cols = 8;
  const rows = Math.ceil(tools.length / cols);
  const tileW = 140;
  const tileH = 92;
  const gap = 14;
  const startX = Math.round((W - (cols * tileW + (cols - 1) * gap)) / 2);
  const startY = 66;
  const H = startY + rows * tileH + (rows - 1) * gap + 26;

  let tilesMarkup = '';
  let textForFont = 'TECH STACK & TOOLING ';

  tools.forEach((tool, idx) => {
    const r = Math.floor(idx / cols);
    const c = idx % cols;
    const x = startX + c * (tileW + gap);
    const y = startY + r * (tileH + gap);
    const delay = (idx * 0.06).toFixed(2);
    textForFont += `${tool.name} `;

    tilesMarkup += `
      <g class="stack-tile" style="animation-delay:${delay}s">
        <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="12" fill="${p.tileBg}" stroke="${p.border}" stroke-width="1.5"/>
        ${renderIconSvg(tool.slug, tool.customIcon, x + tileW / 2 - 15, y + 18, 30, p.accent)}
        <text x="${x + tileW / 2}" y="${y + 72}" font-size="12.5" font-weight="700" text-anchor="middle" fill="${p.text}">${esc(tool.name)}</text>
      </g>
    `;
  });

  const styles = `
    .stack-tile {
      transform-box: fill-box;
      transform-origin: center;
      animation: tileFlip 12s ease-in-out infinite;
    }
    @keyframes tileFlip {
      0%, 70% { opacity: 1; transform: scaleY(1); }
      75% { opacity: 0; transform: scaleY(0.15); }
      88%, 100% { opacity: 1; transform: scaleY(1); }
    }
  `;

  const body = `
    ${cardFrame(W, H, p)}
    <rect x="24" y="18" width="10" height="10" rx="2.5" fill="${p.accent}"/>
    <text x="44" y="28" font-size="14" font-weight="700" fill="${p.text}">TECH STACK &amp; TOOLING</text>
    <text x="${W - 28}" y="28" font-size="12" text-anchor="end" fill="${p.muted}">${tools.length} TOOLS</text>
    <line x1="24" y1="46" x2="${W - 24}" y2="46" stroke="${p.border}" stroke-width="1"/>
    ${tilesMarkup}
  `;

  return wrapSvg({
    width: W,
    height: H,
    title: 'Tech Stack',
    desc: tools.map((t) => t.name).join(', '),
    textForFont: `${textForFont}${tools.length} TOOLS`,
    styles,
    body,
  });
}

// 4. STATS CARD (630x330 half width, stacked block towers on log scale)
async function renderStatsCard(gh, mode, accent) {
  const p = getPalette(accent, mode);
  const W = 630;
  const H = 330;

  const metrics = [
    { label: 'Commits', value: gh.stats.commits },
    { label: 'PRs', value: gh.stats.prs },
    { label: 'Issues', value: gh.stats.issues },
    { label: 'Stars', value: gh.stats.stars },
    { label: 'Repos', value: gh.stats.repos },
  ];

  const maxBlocks = 9;
  const blockW = 72;
  const blockH = 16;
  const blockGap = 5;
  const colGap = 36;
  const startX = 62;
  const baseY = 276;

  let towersMarkup = '';
  let textForFont = 'GITHUB STATS Sample data ';

  metrics.forEach((m, idx) => {
    const x = startX + idx * (blockW + colGap);
    const val = Number(m.value) || 0;
    const blocks =
      val <= 0 ? 0 : Math.min(maxBlocks, Math.max(1, Math.round(Math.log10(val + 1) * 3.1)));
    textForFont += `${m.label} ${val} `;

    // Ghost background slots
    for (let b = 0; b < maxBlocks; b += 1) {
      const y = baseY - (b + 1) * (blockH + blockGap);
      towersMarkup += `<rect x="${x}" y="${y}" width="${blockW}" height="${blockH}" rx="4" fill="${p.levels[0]}" opacity="0.55"/>`;
    }

    // Active falling stacked blocks
    for (let b = 0; b < blocks; b += 1) {
      const y = baseY - (b + 1) * (blockH + blockGap);
      const shadeIdx = Math.min(4, Math.max(1, Math.ceil(((b + 1) / Math.max(1, blocks)) * 4)));
      const delay = (idx * 0.12 + b * 0.045).toFixed(2);
      towersMarkup += `<rect class="drop-block" x="${x}" y="${y}" width="${blockW}" height="${blockH}" rx="4" fill="${p.levels[shadeIdx]}" style="animation-delay:${delay}s"/>`;
    }

    const labelY = baseY - Math.max(1, blocks) * (blockH + blockGap) - 10;
    towersMarkup += `<text class="tower-val" x="${x + blockW / 2}" y="${labelY}" font-size="15" font-weight="700" text-anchor="middle" fill="${p.text}" style="animation-delay:${(idx * 0.12 + 0.25).toFixed(2)}s">${val}</text>`;
    towersMarkup += `<text x="${x + blockW / 2}" y="${baseY + 24}" font-size="12.5" font-weight="700" text-anchor="middle" fill="${p.muted}">${m.label}</text>`;
  });

  const styles = `
    .drop-block {
      transform-box: fill-box;
      transform-origin: center;
      animation: blockDrop 12s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    .tower-val {
      animation: fadeVal 12s ease-in-out infinite;
    }
    @keyframes blockDrop {
      0%, 70% { opacity: 1; transform: translateY(0); }
      75% { opacity: 0; transform: translateY(-28px); }
      88%, 100% { opacity: 1; transform: translateY(0); }
    }
    @keyframes fadeVal {
      0%, 70% { opacity: 1; }
      75% { opacity: 0; }
      90%, 100% { opacity: 1; }
    }
  `;

  const body = `
    ${cardFrame(W, H, p)}
    <rect x="24" y="18" width="10" height="10" rx="2.5" fill="${p.accent}"/>
    <text x="44" y="28" font-size="14" font-weight="700" fill="${p.text}">GITHUB STATS</text>
    ${gh.isSample ? sampleBadge(W - 128, 13, p) : `<text x="${W - 24}" y="28" font-size="11.5" text-anchor="end" fill="${p.muted}">LOG SCALE</text>`}
    <line x1="24" y1="46" x2="${W - 24}" y2="46" stroke="${p.border}" stroke-width="1"/>
    ${towersMarkup}
  `;

  return wrapSvg({
    width: W,
    height: H,
    title: 'GitHub Stats',
    desc: metrics.map((m) => `${m.label}: ${m.value}`).join(', '),
    textForFont: `${textForFont}LOG SCALE`,
    styles,
    body,
  });
}

// 5. LANGUAGES CARD (630x330 half width, 10x10 percentage grid)
async function renderLanguagesCard(gh, mode, accent) {
  const p = getPalette(accent, mode);
  const W = 630;
  const H = 330;

  const rawLangs = (gh.languages || []).filter((l) => l.size > 0).slice(0, 5);
  const totalSize = rawLangs.reduce((s, l) => s + l.size, 0) || 1;

  // Allocate exact integer percentages summing to 100
  const langs = rawLangs.map((l, idx) => ({
    name: l.name,
    color: p.levels[4 - Math.min(3, idx)], // keep harmonious theme palette shades for cohesive visual look
    langDotColor: l.color || p.accent,
    rawPct: (l.size / totalSize) * 100,
    pct: Math.floor((l.size / totalSize) * 100),
  }));

  let assigned = langs.reduce((s, l) => s + l.pct, 0);
  const order = [...langs].sort((a, b) => (b.rawPct % 1) - (a.rawPct % 1));
  let k = 0;
  while (assigned < 100 && order.length > 0) {
    order[k % order.length].pct += 1;
    assigned += 1;
    k += 1;
  }

  // Build 100 square colors
  const cellColors = [];
  for (const lang of langs) {
    for (let i = 0; i < lang.pct; i += 1) {
      cellColors.push(lang.color);
    }
  }
  while (cellColors.length < 100) cellColors.push(p.levels[0]);

  const gStartX = 32;
  const gStartY = 66;
  const cell = 24;
  const sq = 20;
  let gridMarkup = '';

  for (let idx = 0; idx < 100; idx += 1) {
    const r = Math.floor(idx / 10);
    const c = idx % 10;
    const x = gStartX + c * cell;
    const y = gStartY + r * cell;
    const delay = (idx * 0.018).toFixed(2);
    gridMarkup += `<rect class="lang-sq" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="4" fill="${cellColors[idx]}" style="animation-delay:${delay}s"/>`;
  }

  let legendMarkup = '';
  let textForFont = 'LANGUAGES 1% PER SQUARE Sample data ';
  langs.forEach((lang, idx) => {
    const ly = 96 + idx * 42;
    textForFont += `${lang.name} ${lang.pct}% `;
    legendMarkup += `
      <g>
        <rect x="304" y="${ly - 12}" width="16" height="16" rx="4" fill="${lang.color}"/>
        <text x="330" y="${ly}" font-size="14" font-weight="700" fill="${p.text}">${esc(lang.name)}</text>
        <text x="${W - 30}" y="${ly}" font-size="14" font-weight="700" text-anchor="end" fill="${p.muted}">${lang.pct}%</text>
      </g>
    `;
  });

  const styles = `
    .lang-sq {
      transform-box: fill-box;
      transform-origin: center;
      animation: sqFill 12s ease-in-out infinite;
    }
    @keyframes sqFill {
      0%, 70% { opacity: 1; transform: scale(1); }
      75% { opacity: 0.1; transform: scale(0.3); }
      88%, 100% { opacity: 1; transform: scale(1); }
    }
  `;

  const body = `
    ${cardFrame(W, H, p)}
    <rect x="24" y="18" width="10" height="10" rx="2.5" fill="${p.accent}"/>
    <text x="44" y="28" font-size="14" font-weight="700" fill="${p.text}">TOP LANGUAGES</text>
    ${gh.isSample ? sampleBadge(W - 128, 13, p) : `<text x="${W - 24}" y="28" font-size="11.5" text-anchor="end" fill="${p.muted}">1 SQUARE = 1%</text>`}
    <line x1="24" y1="46" x2="${W - 24}" y2="46" stroke="${p.border}" stroke-width="1"/>
    ${gridMarkup}
    ${legendMarkup}
  `;

  return wrapSvg({
    width: W,
    height: H,
    title: 'Top Languages (10x10 Grid)',
    desc: langs.map((l) => `${l.name} ${l.pct}%`).join(', '),
    textForFont: `${textForFont}TOP LANGUAGES 1 SQUARE = 1%`,
    styles,
    body,
  });
}

// 6. STREAK CARD (1280x300 full width, full year graph + longest streak animation)
async function renderStreakCard(gh, mode, accent) {
  const p = getPalette(accent, mode);
  const W = 1280;
  const H = 300;
  const weeks = gh.calendar.weeks || [];
  const longest = gh.calendar.longestStreak || {};
  const current = gh.calendar.currentStreak || {};

  const levelMap = {
    NONE: 0,
    FIRST_QUARTILE: 1,
    SECOND_QUARTILE: 2,
    THIRD_QUARTILE: 3,
    FOURTH_QUARTILE: 4,
  };

  const gStartX = 28;
  const gStartY = 82;
  const cell = 15.5;
  const sq = 12.5;
  let calMarkup = '';
  let streakStep = 0;

  weeks.forEach((week, wIdx) => {
    (week.contributionDays || []).forEach((day, dIdx) => {
      const x = gStartX + wIdx * cell;
      const y = gStartY + dIdx * cell;
      const lvl = levelMap[day.contributionLevel] ?? 0;
      const fill = p.levels[lvl];
      const inLongest =
        longest.start && longest.end && day.date >= longest.start && day.date <= longest.end;

      if (inLongest) {
        const delay = (0.8 + streakStep * 0.045).toFixed(2);
        streakStep += 1;
        calMarkup += `<rect x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.5" fill="${fill}"/>`;
        calMarkup += `<rect class="streak-hi" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.5" fill="${p.levels[4]}" stroke="${p.text}" stroke-width="1" style="animation-delay:${delay}s"/>`;
      } else {
        const delay = ((wIdx * 0.025) + (dIdx * 0.015)).toFixed(2);
        calMarkup += `<rect class="cal-day" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.5" fill="${fill}" style="animation-delay:${delay}s"/>`;
      }
    });
  });

  const panelX = 884;
  const totalStr = `${gh.calendar.totalContributions}`;
  const currStr = `${current.count || 0} days`;
  const longStr = `${longest.count || 0} days`;
  const currDates = current.start ? `${formatShortDate(current.start)} – ${formatShortDate(current.end)}` : 'No active streak';
  const longDates = longest.start ? `${formatShortDate(longest.start)} – ${formatShortDate(longest.end)}` : 'N/A';

  const summaryRows = [
    { label: 'TOTAL CONTRIBUTIONS', val: totalStr, sub: 'Past 52 weeks' },
    { label: 'CURRENT STREAK', val: currStr, sub: currDates },
    { label: 'LONGEST STREAK', val: longStr, sub: longDates },
  ];

  let summaryMarkup = '';
  summaryRows.forEach((row, idx) => {
    const ry = 70 + idx * 70;
    summaryMarkup += `
      <rect x="${panelX}" y="${ry}" width="368" height="58" rx="10" fill="${p.tileBg}" stroke="${p.border}" stroke-width="1"/>
      <text x="${panelX + 16}" y="${ry + 22}" font-size="11" font-weight="700" fill="${p.muted}">${row.label}</text>
      <text x="${panelX + 16}" y="${ry + 44}" font-size="18" font-weight="700" fill="${idx === 2 ? p.accent : p.text}">${esc(row.val)}</text>
      <text x="${panelX + 352}" y="${ry + 43}" font-size="11.5" text-anchor="end" fill="${p.muted}">${esc(row.sub)}</text>
    `;
  });

  const styles = `
    .cal-day {
      animation: calWave 12s ease-in-out infinite;
    }
    .streak-hi {
      transform-box: fill-box;
      transform-origin: center;
      animation: streakPop 12s ease-in-out infinite;
    }
    @keyframes calWave {
      0%, 70% { opacity: 1; }
      75% { opacity: 0.15; }
      88%, 100% { opacity: 1; }
    }
    @keyframes streakPop {
      0%, 70% { opacity: 1; transform: scale(1); }
      75% { opacity: 0; transform: scale(0.4); }
      92%, 100% { opacity: 1; transform: scale(1); }
    }
  `;

  const body = `
    ${cardFrame(W, H, p)}
    <rect x="24" y="18" width="10" height="10" rx="2.5" fill="${p.accent}"/>
    <text x="44" y="28" font-size="14" font-weight="700" fill="${p.text}">YEARLY CONTRIBUTION GRAPH &amp; STREAKS</text>
    ${gh.isSample ? sampleBadge(W - 128, 13, p) : `<text x="${W - 28}" y="28" font-size="12" text-anchor="end" fill="${p.muted}">@ ${esc(gh.username)}</text>`}
    <line x1="24" y1="46" x2="${W - 24}" y2="46" stroke="${p.border}" stroke-width="1"/>
    ${calMarkup}
    <text x="28" y="220" font-size="11.5" fill="${p.muted}">Highlighted squares trace the longest active commit streak day by day.</text>
    <g transform="translate(28, 240)">
      <text x="0" y="12" font-size="11" fill="${p.muted}">Less</text>
      ${p.levels.map((col, idx) => `<rect x="${36 + idx * 17}" y="1" width="13" height="13" rx="2.5" fill="${col}"/>`).join('')}
      <text x="128" y="12" font-size="11" fill="${p.muted}">More</text>
    </g>
    ${summaryMarkup}
  `;

  return wrapSvg({
    width: W,
    height: H,
    title: 'Contribution Calendar & Streaks',
    desc: `${totalStr} contributions; longest streak ${longStr}`,
    textForFont: `YEARLY CONTRIBUTION GRAPH & STREAKS Sample data TOTAL CONTRIBUTIONS CURRENT STREAK LONGEST STREAK Past 52 weeks Less More Highlighted squares trace the longest active commit streak day by day. ${totalStr} ${currStr} ${longStr} ${currDates} ${longDates} ${gh.username}`,
    styles,
    body,
  });
}

// 7A. PROJECTS HEADING CARD (1280x76)
async function renderProjectsHeading(config, mode) {
  const p = getPalette(config.accent, mode);
  const W = 1280;
  const H = 76;

  const body = `
    ${cardFrame(W, H, p)}
    <rect x="24" y="33" width="10" height="10" rx="2.5" fill="${p.accent}"/>
    <text x="44" y="43" font-size="15" font-weight="700" fill="${p.text}">FEATURED REPOSITORIES</text>
    <text x="${W - 30}" y="43" font-size="12" text-anchor="end" fill="${p.muted}">CLICK ANY CARD TO OPEN REPO →</text>
  `;

  return wrapSvg({
    width: W,
    height: H,
    title: 'Featured Repositories',
    desc: 'Section heading for pinned projects',
    textForFont: 'FEATURED REPOSITORIES CLICK ANY CARD TO OPEN REPO →',
    styles: '',
    body,
  });
}

// 7B. PROJECT CARD (630x220 half width)
async function renderProjectCard(project, idx, mode, accent) {
  const p = getPalette(accent, mode);
  const W = 630;
  const H = 220;
  const lines = wrapText(project.description, 52, 2);

  let tagsMarkup = '';
  let tagX = 28;
  (project.tags || []).slice(0, 3).forEach((tag) => {
    const tagW = Math.max(54, tag.length * 8.2 + 20);
    tagsMarkup += `
      <rect x="${tagX}" y="166" width="${tagW}" height="26" rx="6" fill="${p.badgeBg}" stroke="${p.border}" stroke-width="1"/>
      <text x="${tagX + tagW / 2}" y="183" font-size="11.5" font-weight="700" text-anchor="middle" fill="${p.muted}">${esc(tag)}</text>
    `;
    tagX += tagW + 10;
  });

  // Animated corner indicator squares
  const squares = [0, 1, 2, 3]
    .map(
      (s) =>
        `<rect class="proj-sq" x="${W - 92 + s * 17}" y="26" width="12" height="12" rx="2.5" fill="${p.levels[Math.min(4, s + 1)]}" style="animation-delay:${(idx * 0.15 + s * 0.08).toFixed(2)}s"/>`
    )
    .join('');

  const styles = `
    .proj-sq {
      transform-box: fill-box;
      transform-origin: center;
      animation: projBlink 12s ease-in-out infinite;
    }
    @keyframes projBlink {
      0%, 70% { opacity: 1; transform: scale(1); }
      75% { opacity: 0.15; transform: scale(0.4); }
      88%, 100% { opacity: 1; transform: scale(1); }
    }
  `;

  const body = `
    ${cardFrame(W, H, p)}
    <rect x="28" y="26" width="10" height="10" rx="2.5" fill="${p.accent}"/>
    <text x="48" y="37" font-size="18" font-weight="700" fill="${p.text}">${esc(project.name)}</text>
    ${squares}

    <text x="28" y="78" font-size="13.5" fill="${p.muted}">${esc(lines[0] || '')}</text>
    ${lines[1] ? `<text x="28" y="100" font-size="13.5" fill="${p.muted}">${esc(lines[1])}</text>` : ''}

    <circle cx="34" cy="138" r="5.5" fill="${project.languageColor || p.accent}"/>
    <text x="48" y="142" font-size="12.5" font-weight="700" fill="${p.text}">${esc(project.language)}</text>
    <text x="${W - 28}" y="142" font-size="12" text-anchor="end" fill="${p.accent}">OPEN REPO →</text>

    ${tagsMarkup}
  `;

  return wrapSvg({
    width: W,
    height: H,
    title: project.name,
    desc: project.description,
    textForFont: `${project.name} ${project.description} ${project.language} ${(project.tags || []).join(' ')} OPEN REPO →`,
    styles,
    body,
  });
}

// 8. LINK BUTTON CARD (300x84)
async function renderLinkCard(link, idx, mode, accent) {
  const p = getPalette(accent, mode);
  const W = 300;
  const H = 84;

  const styles = `
    .link-dot {
      transform-box: fill-box;
      transform-origin: center;
      animation: linkPulse 12s ease-in-out infinite;
    }
    @keyframes linkPulse {
      0%, 70%, 92%, 100% { opacity: 1; transform: scale(1); }
      75% { opacity: 0.2; transform: scale(0.4); }
      86% { opacity: 1; transform: scale(1.1); }
    }
  `;

  const body = `
    ${cardFrame(W, H, p)}
    <rect x="16" y="16" width="52" height="52" rx="12" fill="${p.tileBg}" stroke="${p.border}" stroke-width="1"/>
    ${renderIconSvg(link.slug, link.customIcon, 29, 29, 26, p.accent)}
    <text x="84" y="40" font-size="16" font-weight="700" fill="${p.text}">${esc(link.label)}</text>
    <text x="84" y="60" font-size="11.5" fill="${p.muted}">CONNECT →</text>
    <rect class="link-dot" x="${W - 28}" y="36" width="10" height="10" rx="2.5" fill="${p.accent}" style="animation-delay:${(idx * 0.14).toFixed(2)}s"/>
  `;

  return wrapSvg({
    width: W,
    height: H,
    title: `${link.label} link`,
    desc: link.url,
    textForFont: `${link.label} CONNECT →`,
    styles,
    body,
  });
}

// 9. FOOTER CARD (1280x112)
async function renderFooterCard(config, mode) {
  const p = getPalette(config.accent, mode);
  const W = 1280;
  const H = 112;
  const barCount = 24;
  const startX = 330;
  let bars = '';

  for (let i = 0; i < barCount; i += 1) {
    const bx = startX + i * 24;
    const delay = (0.2 + i * 0.055).toFixed(2);
    bars += `<rect x="${bx}" y="46" width="18" height="18" rx="4" fill="${p.levels[0]}"/>`;
    bars += `<rect class="bar-fill" x="${bx}" y="46" width="18" height="18" rx="4" fill="${p.levels[Math.min(4, Math.floor(i / 6) + 1)]}" style="animation-delay:${delay}s"/>`;
  }

  const styles = `
    .bar-fill {
      transform-box: fill-box;
      transform-origin: center;
      animation: barProgress 12s ease-in-out infinite;
    }
    .done-text {
      animation: doneReveal 12s ease-in-out infinite;
    }
    @keyframes barProgress {
      0%, 70% { opacity: 1; transform: scale(1); }
      75% { opacity: 0; transform: scale(0.3); }
      88%, 100% { opacity: 1; transform: scale(1); }
    }
    @keyframes doneReveal {
      0%, 70%, 92%, 100% { opacity: 1; }
      75%, 86% { opacity: 0.25; }
    }
  `;

  const body = `
    ${cardFrame(W, H, p)}
    <rect x="28" y="49" width="12" height="12" rx="3" fill="${p.accent}"/>
    <text x="50" y="60" font-size="15" font-weight="700" fill="${p.text}">$ git push origin main</text>
    ${bars}
    <text class="done-text" x="${W - 32}" y="60" font-size="14.5" font-weight="700" text-anchor="end" fill="${p.accent}">Everything up-to-date</text>
  `;

  return wrapSvg({
    width: W,
    height: H,
    title: 'Footer — git push origin main',
    desc: 'Everything up-to-date',
    textForFont: '$ git push origin main Everything up-to-date',
    styles,
    body,
  });
}

function pictureTag(prefix, name, alt, widthAttr = '100%') {
  return `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="${prefix}/${name}-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="${prefix}/${name}-light.svg">
  <img alt="${esc(alt)}" src="${prefix}/${name}-dark.svg" width="${widthAttr}">
</picture>`;
}

function buildReadme(config, prefix) {
  const projects = config.projects.slice(0, 4);
  const links = config.links.slice(0, 4);

  const projectLink = (proj, idx) =>
    `<a href="${esc(proj.url)}">${pictureTag(prefix, `project-${idx + 1}`, `${proj.name} — ${proj.description}`, '49%')}</a>`;

  const linkButton = (lnk, idx) =>
    `<a href="${esc(lnk.url)}">${pictureTag(prefix, `links-${idx + 1}`, `${lnk.label} profile link`, '23%')}</a>`;

  return `<div align="center">

${pictureTag(prefix, 'header', `${config.headerName} animated GitHub profile header`, '100%')}

<br>

${pictureTag(prefix, 'about', `About ${config.headerName} presented as a git log timeline`, '100%')}

<br>

${pictureTag(prefix, 'stack', `Technical stack: ${config.stack.map((s) => s.name).join(', ')}`, '100%')}

<br>

${pictureTag(prefix, 'stats', 'GitHub commits, PRs, issues, stars, and repositories tower chart', '49%')}
${pictureTag(prefix, 'languages', 'Top languages 10x10 percentage grid', '49%')}

<br>

${pictureTag(prefix, 'streak', 'Yearly GitHub contribution graph and longest streak card', '100%')}

<br>

${pictureTag(prefix, 'projects-heading', 'Featured repositories heading', '100%')}

<br>

${projectLink(projects[0], 0)}
${projectLink(projects[1], 1)}

<br>

${projectLink(projects[2], 2)}
${projectLink(projects[3], 3)}

<br>

${links.map((l, idx) => linkButton(l, idx)).join('\n')}

<br>

${pictureTag(prefix, 'footer', 'git push origin main — Everything up-to-date', '100%')}

</div>
`;
}

function buildPreviewHtml(config, prefixFromProfileDir) {
  const accentHex = getPalette(config.accent, 'dark').accent;
  const cards = (mode) => `
    <div class="stack">
      <img src="${prefixFromProfileDir}/header-${mode}.svg" class="full" alt="Header"/>
      <img src="${prefixFromProfileDir}/about-${mode}.svg" class="full" alt="About"/>
      <img src="${prefixFromProfileDir}/stack-${mode}.svg" class="full" alt="Stack"/>
      <div class="pair">
        <img src="${prefixFromProfileDir}/stats-${mode}.svg" alt="Stats"/>
        <img src="${prefixFromProfileDir}/languages-${mode}.svg" alt="Languages"/>
      </div>
      <img src="${prefixFromProfileDir}/streak-${mode}.svg" class="full" alt="Streak"/>
      <img src="${prefixFromProfileDir}/projects-heading-${mode}.svg" class="full" alt="Projects Heading"/>
      <div class="pair">
        <img src="${prefixFromProfileDir}/project-1-${mode}.svg" alt="Project 1"/>
        <img src="${prefixFromProfileDir}/project-2-${mode}.svg" alt="Project 2"/>
      </div>
      <div class="pair">
        <img src="${prefixFromProfileDir}/project-3-${mode}.svg" alt="Project 3"/>
        <img src="${prefixFromProfileDir}/project-4-${mode}.svg" alt="Project 4"/>
      </div>
      <div class="links">
        <img src="${prefixFromProfileDir}/links-1-${mode}.svg" alt="Link 1"/>
        <img src="${prefixFromProfileDir}/links-2-${mode}.svg" alt="Link 2"/>
        <img src="${prefixFromProfileDir}/links-3-${mode}.svg" alt="Link 3"/>
        <img src="${prefixFromProfileDir}/links-4-${mode}.svg" alt="Link 4"/>
      </div>
      <img src="${prefixFromProfileDir}/footer-${mode}.svg" class="full" alt="Footer"/>
    </div>
  `;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <title>GitHub Profile Cards Preview — ${esc(config.headerName)}</title>
  <style>
    body { margin: 0; font-family: system-ui, sans-serif; background: #0d1117; color: #e6edf3; padding: 24px; }
    .tabs { max-width: 896px; margin: 0 auto 16px; display: flex; gap: 10px; align-items: center; }
    button { padding: 8px 16px; border-radius: 8px; border: 1px solid #30363d; background: #161b22; color: #e6edf3; cursor: pointer; font-weight: 600; }
    button.active { background: ${accentHex}; border-color: ${accentHex}; color: #fff; }
    .frame { max-width: 896px; margin: 0 auto; padding: 24px; border-radius: 12px; border: 1px solid #30363d; }
    .frame.light { background: #ffffff; border-color: #d0d7de; }
    .frame.dark { background: #0d1117; }
    .stack { display: flex; flex-direction: column; gap: 12px; }
    .full { width: 100%; display: block; }
    .pair { display: flex; justify-content: space-between; gap: 12px; }
    .pair img { width: 49%; display: block; }
    .links { display: flex; justify-content: space-between; gap: 10px; }
    .links img { width: 23.5%; display: block; }
    .hidden { display: none; }
  </style>
</head>
<body>
  <div class="tabs">
    <button id="btn-dark" class="active" onclick="setMode('dark')">Dark Mode (GitHub 896px)</button>
    <button id="btn-light" onclick="setMode('light')">Light Mode (GitHub 896px)</button>
  </div>
  <div id="view-dark" class="frame dark">${cards('dark')}</div>
  <div id="view-light" class="frame light hidden">${cards('light')}</div>
  <script>
    function setMode(m) {
      document.getElementById('view-dark').classList.toggle('hidden', m !== 'dark');
      document.getElementById('view-light').classList.toggle('hidden', m !== 'light');
      document.getElementById('btn-dark').classList.toggle('active', m === 'dark');
      document.getElementById('btn-light').classList.toggle('active', m === 'light');
    }
  </script>
</body>
</html>`;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const config = JSON.parse(fs.readFileSync(args.config, 'utf8'));
  const gh = loadGithubData(config.username);
  const avatarPath = path.isAbsolute(config.avatar)
    ? config.avatar
    : path.join(ROOT_DIR, config.avatar);

  const mosaic = await buildPhotoMosaic(avatarPath, config.avatarCrop || {});
  fs.mkdirSync(args.outDir, { recursive: true });

  const writeCard = async (name, svgPromise) => {
    const svg = await svgPromise;
    fs.writeFileSync(path.join(args.outDir, name), svg, 'utf8');
  };

  for (const mode of ['light', 'dark']) {
    await writeCard(`header-${mode}.svg`, renderHeaderCard(config, mosaic, mode));
    await writeCard(`about-${mode}.svg`, renderAboutCard(config, mode));
    await writeCard(`stack-${mode}.svg`, renderStackCard(config, mode));
    await writeCard(`stats-${mode}.svg`, renderStatsCard(gh, mode, config.accent));
    await writeCard(`languages-${mode}.svg`, renderLanguagesCard(gh, mode, config.accent));
    await writeCard(`streak-${mode}.svg`, renderStreakCard(gh, mode, config.accent));
    await writeCard(`projects-heading-${mode}.svg`, renderProjectsHeading(config, mode));

    const projects = config.projects.slice(0, 4);
    for (let i = 0; i < projects.length; i += 1) {
      await writeCard(
        `project-${i + 1}-${mode}.svg`,
        renderProjectCard(projects[i], i, mode, config.accent)
      );
    }

    const links = config.links.slice(0, 4);
    for (let i = 0; i < links.length; i += 1) {
      await writeCard(`links-${i + 1}-${mode}.svg`, renderLinkCard(links[i], i, mode, config.accent));
    }

    await writeCard(`footer-${mode}.svg`, renderFooterCard(config, mode));
  }

  fs.writeFileSync(args.readmePath, buildReadme(config, args.cardRelPrefix), 'utf8');

  const previewDir = path.dirname(args.previewPath);
  const relCardsFromPreview = path.relative(previewDir, args.outDir).replace(/\\/g, '/');
  fs.writeFileSync(args.previewPath, buildPreviewHtml(config, relCardsFromPreview), 'utf8');

  console.log(`[render] Generated 34 validated SVG cards in ${path.relative(ROOT_DIR, args.outDir)}`);
  console.log(`[render] Wrote ${path.relative(ROOT_DIR, args.readmePath)} and ${path.relative(ROOT_DIR, args.previewPath)}`);
}

main().catch((err) => {
  console.error('[render] Failed:', err);
  process.exit(1);
});
