/**
 * Renders the Portfolio-VIPIN themed GitHub Profile README & dual-mode (dark/light) animated SVGs.
 * Combines Portfolio typography (Orbitron, JetBrains Mono, Plus Jakarta Sans) & glassmorphism UI
 * with all 8 production projects, 6 verified skill badges/certifications, experience, education,
 * and live GitHub GraphQL telemetry.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildEmbeddedFontCss } from './lib/fontSubset.mjs';
import { getTheme } from './lib/palette.mjs';
import { getBrandTint, renderIconSvg } from './lib/icons.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const configPath = path.join(__dirname, 'config.json');
const githubDataPath = path.join(__dirname, 'data', 'github.json');
const cardsDir = path.join(__dirname, 'cards');

const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));

function esc(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function wrapLines(text, maxChars, maxLines = 2) {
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
      if (lines.length === maxLines - 1) {
        // pack remaining or clamp neatly on last line
      }
    }
  }
  if (current) lines.push(current);

  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    const tail = kept[maxLines - 1];
    kept[maxLines - 1] =
      tail.length > maxChars - 3 ? `${tail.slice(0, maxChars - 3).trim()}...` : `${tail}...`;
    return kept;
  }
  return lines;
}

function buildSampleGithubData(username) {
  const end = new Date('2026-12-15T00:00:00Z');
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - 52 * 7 - 6);
  const weeks = [];
  let cursor = new Date(start);
  let total = 0;

  for (let w = 0; w < 53; w += 1) {
    const days = [];
    for (let d = 0; d < 7; d += 1) {
      const iso = cursor.toISOString().slice(0, 10);
      const seed = (w * 11 + d * 17 + 5) % 23;
      const inStreak = w >= 24 && w <= 28;
      let count = 0;
      if (cursor <= end) {
        if (inStreak) count = 3 + ((w + d) % 6);
        else if (seed < 9) count = 0;
        else if (seed < 14) count = 1 + (seed % 3);
        else if (seed < 19) count = 4 + (seed % 4);
        else count = 7 + (seed % 5);
      }
      total += count;
      days.push({
        date: iso,
        contributionCount: count,
        contributionLevel:
          count === 0
            ? 'NONE'
            : count <= 2
              ? 'FIRST_QUARTILE'
              : count <= 5
                ? 'SECOND_QUARTILE'
                : count <= 8
                  ? 'THIRD_QUARTILE'
                  : 'FOURTH_QUARTILE',
      });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    weeks.push({ contributionDays: days });
  }

  return {
    isSample: true,
    username,
    stats: {
      commits: 342,
      pullRequests: 18,
      issues: 14,
      stars: 24,
      repos: 16,
      totalContributions: total,
    },
    languages: [
      { name: 'JavaScript', color: '#F7DF1E', percent: 38, size: 38000 },
      { name: 'Dart', color: '#00B4AB', percent: 24, size: 24000 },
      { name: 'Python', color: '#3572A5', percent: 18, size: 18000 },
      { name: 'TypeScript', color: '#3178C6', percent: 12, size: 12000 },
      { name: 'HTML / CSS', color: '#E34C26', percent: 8, size: 8000 },
    ],
    calendar: { totalContributions: total, weeks },
    streaks: {
      current: { count: 9, start: '2026-12-07', end: '2026-12-15' },
      longest: { count: 35, start: '2026-06-14', end: '2026-07-18' },
    },
  };
}

function loadGithubData() {
  if (fs.existsSync(githubDataPath)) {
    const raw = JSON.parse(fs.readFileSync(githubDataPath, 'utf8'));
    return { ...raw, isSample: false };
  }
  return buildSampleGithubData(config.username);
}

function fmtDateRange(streak) {
  if (!streak || !streak.count || !streak.start || !streak.end) return 'No active streak';
  const fmt = (iso) => {
    const [y, m, d] = iso.split('-').map(Number);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${months[m - 1]} ${d}, ${y}`;
  };
  return `${fmt(streak.start)} – ${fmt(streak.end)}`;
}

async function wrapCardSvg({ id, width, height, mode, usedText, fontFamilies, extraCss = '', body }) {
  const t = getTheme(mode);
  const fontCss = await buildEmbeddedFontCss(usedText, fontFamilies);
  const gridId = `grid-${id}-${mode}`;
  const glowA = `glowA-${id}-${mode}`;
  const glowB = `glowB-${id}-${mode}`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(id)}">
  <defs>
    <pattern id="${gridId}" width="32" height="32" patternUnits="userSpaceOnUse">
      <path d="M 32 0 L 0 0 0 32" fill="none" stroke="${t.gridLine}" stroke-width="1"/>
    </pattern>
    <radialGradient id="${glowA}" cx="50%" cy="15%" r="65%">
      <stop offset="0%" stop-color="${t.glowPrimary}"/>
      <stop offset="100%" stop-color="${t.bg}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="${glowB}" cx="15%" cy="85%" r="55%">
      <stop offset="0%" stop-color="${t.glowCyan}"/>
      <stop offset="100%" stop-color="${t.bg}" stop-opacity="0"/>
    </radialGradient>
    <clipPath id="clip-${id}-${mode}">
      <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="16"/>
    </clipPath>
    <style>
      ${fontCss}
      .orb { font-family: 'Orbitron', sans-serif; }
      .mono { font-family: 'JetBrains Mono', monospace; }
      .sans { font-family: 'Plus Jakarta Sans', sans-serif; }
      @keyframes pulseDot {
        0%, 100% { opacity: 1; transform: scale(1); }
        50% { opacity: 0.45; transform: scale(0.86); }
      }
      @keyframes blinkCursor {
        0%, 49% { opacity: 1; }
        50%, 100% { opacity: 0.15; }
      }
      @keyframes sweepBar {
        0% { transform: translateX(-180px); opacity: 0; }
        25% { opacity: 0.85; }
        75% { opacity: 0.85; }
        100% { transform: translateX(${width}px); opacity: 0; }
      }
      @keyframes tilePulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.72; }
      }
      .dot-pulse { animation: pulseDot 2.4s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
      .cursor-blink { animation: blinkCursor 1.1s steps(1, end) infinite; }
      .sweep-line { animation: sweepBar 6.5s ease-in-out infinite; }
      @media (prefers-reduced-motion: reduce) {
        * { animation: none !important; transition: none !important; }
      }
      ${extraCss}
    </style>
  </defs>
  <g clip-path="url(#clip-${id}-${mode})">
    <rect width="${width}" height="${height}" fill="${t.bg}"/>
    <rect width="${width}" height="${height}" fill="url(#${gridId})"/>
    <rect width="${width}" height="${height}" fill="url(#${glowA})"/>
    <rect width="${width}" height="${height}" fill="url(#${glowB})"/>
    ${body}
    <rect x="0" y="0" width="160" height="2" fill="${t.brandSoft}" class="sweep-line" opacity="0.65"/>
  </g>
  <rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="16" fill="none" stroke="${t.border}" stroke-width="1.25"/>
</svg>\n`;
}

// ============================================================================
// 1. HERO CARD (1280 x 430) — Mirrors Hero.jsx + engineer.config.ts
// ============================================================================
async function renderHeroCard(mode) {
  const t = getTheme(mode);
  const bioLines = wrapLines(config.bio, 64, 3);
  const m = config.metrics;

  const extraText = [
    config.availability,
    config.headline,
    config.subtitle,
    config.roleHighlight,
    ...bioLines,
    config.location,
    m.mcaCgpa,
    m.mcaLabel,
    m.bscCgpa,
    m.bscLabel,
    'engineer.config.ts',
    'Ready to engineer robust software solutions',
    'const engineer = { name: "Vipin B B", education: "MCA @ St. Philomena (9.01 CGPA)", coreStack: ["Flutter", "Node.js", "PostgreSQL", "Python"], specializations: ["Mobile ERP", "Blockchain"], availability: true };',
    'await architect.buildFuture();',
    'Output: System online with 99.98% reliability.',
    '08 PRODUCTION APPS',
  ].join(' ');

  const body = `
    <!-- Top Availability Status Badge -->
    <g transform="translate(46, 38)">
      <rect x="0" y="0" width="496" height="30" rx="8" fill="${t.glassCard}" stroke="${t.border}"/>
      <circle cx="18" cy="15" r="4" fill="${t.emeraldSoft}" class="dot-pulse"/>
      <text x="30" y="19" fill="${t.textSecondary}" font-size="10.5" font-weight="600" letter-spacing="1.2" class="mono">${esc(config.availability)}</text>
    </g>

    <!-- Orbitron Hero Headline -->
    <text x="46" y="132" fill="${t.textPrimary}" font-size="50" font-weight="800" letter-spacing="1" class="orb">${esc(config.headline)}</text>

    <!-- Role & Specialization Subtitle -->
    <text x="46" y="170" fill="${t.textPrimary}" font-size="16" font-weight="700" letter-spacing="1.1" class="orb">SOFTWARE DEVELOPER &amp; MCA GRADUATE <tspan fill="${t.brandSoft}">//</tspan></text>
    <text x="46" y="198" fill="${t.textSecondary}" font-size="12.5" font-weight="700" letter-spacing="0.8" class="mono">${esc(config.roleHighlight)}</text>

    <!-- Crisp Bio Prose -->
    ${bioLines
      .map(
        (line, i) =>
          `<text x="46" y="${238 + i * 24}" fill="${t.textSecondary}" font-size="15.5" font-weight="400" class="sans">${esc(line)}</text>`
      )
      .join('')}

    <!-- Signature Location & Metric Chips -->
    <g transform="translate(46, 326)">
      <rect x="0" y="0" width="258" height="36" rx="8" fill="${t.glassCard}" stroke="${t.border}"/>
      <circle cx="15" cy="18" r="3.5" fill="${t.cyanSoft}"/>
      <text x="26" y="22" fill="${t.textPrimary}" font-size="10.5" font-weight="700" letter-spacing="0.6" class="mono">${esc(config.location.toUpperCase())}</text>

      <rect x="268" y="0" width="176" height="36" rx="8" fill="${t.brandBg}" stroke="${t.brandBorder}"/>
      <text x="356" y="22" text-anchor="middle" fill="${t.brandSoft}" font-size="10.5" font-weight="700" letter-spacing="0.6" class="mono">MCA ${esc(m.mcaCgpa)} • B.Sc ${esc(m.bscCgpa)}</text>

      <rect x="454" y="0" width="156" height="36" rx="8" fill="${t.emeraldBg}" stroke="${t.emeraldBorder}"/>
      <text x="532" y="22" text-anchor="middle" fill="${t.emeraldSoft}" font-size="10.5" font-weight="700" letter-spacing="0.6" class="mono">${esc(m.projectsCount)} LIVE PROJECTS</text>
    </g>

    <text x="46" y="396" fill="${t.textMuted}" font-size="11" letter-spacing="0.8" class="mono">@VIPIN-DEV3 // PORTFOLIO DESIGN SYSTEM • LIVE TELEMETRY ENABLED</text>

    <!-- Right macOS IDE Terminal Window (engineer.config.ts) -->
    <g transform="translate(676, 34)">
      <rect x="0" y="0" width="558" height="360" rx="14" fill="${t.terminalBg}" stroke="${t.border}" stroke-width="1.2"/>
      <rect x="1" y="1" width="556" height="38" rx="13" fill="${t.terminalHeader}"/>
      <line x1="0" y1="39" x2="558" y2="39" stroke="${t.borderSubtle}"/>
      <circle cx="22" cy="20" r="5.5" fill="#ef4444"/>
      <circle cx="40" cy="20" r="5.5" fill="#f59e0b"/>
      <circle cx="58" cy="20" r="5.5" fill="#22c55e"/>
      <text x="279" y="24" text-anchor="middle" fill="${t.textMuted}" font-size="11.5" font-weight="600" class="mono">&gt;_ engineer.config.ts</text>

      <!-- TypeScript Config Body -->
      <text x="24" y="68" fill="${t.syntaxComment}" font-size="12.5" class="mono">// Ready to engineer robust software solutions</text>
      <text x="24" y="92" fill="${t.textPrimary}" font-size="12.5" class="mono"><tspan fill="${t.syntaxKeyword}">const</tspan> <tspan fill="${t.syntaxVar}">engineer</tspan> = {</text>
      <text x="42" y="116" fill="${t.syntaxKey}" font-size="12.5" class="mono">name: <tspan fill="${t.syntaxString}">"Vipin B B"</tspan>,</text>
      <text x="42" y="140" fill="${t.syntaxKey}" font-size="12.5" class="mono">education: <tspan fill="${t.syntaxString}">"MCA @ St. Philomena (9.01 CGPA)"</tspan>,</text>
      <text x="42" y="164" fill="${t.syntaxKey}" font-size="12.5" class="mono">coreStack: [<tspan fill="${t.syntaxString}">"Flutter"</tspan>, <tspan fill="${t.syntaxString}">"Node.js"</tspan>, <tspan fill="${t.syntaxString}">"PostgreSQL"</tspan>,</text>
      <text x="58" y="185" fill="${t.syntaxString}" font-size="12.5" class="mono">"Python"<tspan fill="${t.syntaxKey}">],</tspan></text>
      <text x="42" y="209" fill="${t.syntaxKey}" font-size="12.5" class="mono">specializations: [<tspan fill="${t.syntaxString}">"Mobile ERP"</tspan>, <tspan fill="${t.syntaxString}">"Blockchain"</tspan>],</text>
      <text x="42" y="233" fill="${t.syntaxKey}" font-size="12.5" class="mono">availability: <tspan fill="${t.syntaxBool}">true</tspan></text>
      <text x="24" y="255" fill="${t.textPrimary}" font-size="12.5" class="mono">};</text>

      <!-- Terminal Prompt Output -->
      <text x="24" y="280" fill="${t.syntaxPrompt}" font-size="12" class="mono">→ <tspan fill="${t.textSecondary}">await architect.buildFuture();</tspan></text>
      <rect x="266" y="269" width="7" height="13" fill="${t.brandSoft}" class="cursor-blink"/>
      <text x="24" y="302" fill="${t.emeraldSoft}" font-size="12" class="mono">✓ Output: System online with 99.98% reliability.</text>

      <!-- Bottom Academic Metrics inside Terminal -->
      <line x1="22" y1="314" x2="536" y2="314" stroke="${t.borderSubtle}"/>
      <line x1="279" y1="314" x2="279" y2="352" stroke="${t.borderSubtle}"/>
      <text x="150" y="335" text-anchor="middle" fill="${t.textPrimary}" font-size="17" font-weight="800" class="orb">${esc(m.mcaCgpa)}</text>
      <text x="150" y="350" text-anchor="middle" fill="${t.textMuted}" font-size="10.5" class="sans">${esc(m.mcaLabel)}</text>
      <text x="408" y="335" text-anchor="middle" fill="${t.textPrimary}" font-size="17" font-weight="800" class="orb">${esc(m.bscCgpa)}</text>
      <text x="408" y="350" text-anchor="middle" fill="${t.textMuted}" font-size="10.5" class="sans">${esc(m.bscLabel)}</text>
    </g>
  `;

  return wrapCardSvg({
    id: 'hero',
    width: 1280,
    height: 430,
    mode,
    usedText: extraText,
    fontFamilies: ['orbitron', 'mono', 'sans'],
    body,
  });
}

// ============================================================================
// 2. CLICKABLE CONNECT BUTTONS (302 x 86 each)
// ============================================================================
async function renderLinkCard(link, idx, mode) {
  const t = getTheme(mode);
  const tint = getBrandTint(link.slug, link.customIcon, t.brandSoft, mode === 'dark');
  const iconSvg = renderIconSvg(link.slug, link.customIcon, 26, 26, 22, tint);

  const body = `
    <rect x="16" y="17" width="44" height="44" rx="11" fill="${t.glassElevated}" stroke="${t.border}"/>
    ${iconSvg}
    <text x="74" y="35" fill="${t.textPrimary}" font-size="13.5" font-weight="700" letter-spacing="0.9" class="orb">${esc(link.label)}</text>
    <text x="74" y="55" fill="${t.textSecondary}" font-size="11.5" class="mono">${esc(link.sublabel)}</text>
    <text x="278" y="34" text-anchor="end" fill="${t.brandSoft}" font-size="14" font-weight="700" class="mono">↗</text>
  `;

  return wrapCardSvg({
    id: `link-${idx + 1}`,
    width: 302,
    height: 78,
    mode,
    usedText: `${link.label} ${link.sublabel}`,
    fontFamilies: ['orbitron', 'mono'],
    body,
  });
}

// ============================================================================
// 3. ABOUT, EXPERIENCE & EDUCATION CARD (1280 x 374)
// ============================================================================
async function renderAboutCard(mode) {
  const t = getTheme(mode);
  const exp = config.experience;
  const edu = config.education;
  const e0Lines = wrapLines(exp[0].summary, 76, 2);
  const e1Lines = wrapLines(exp[1].summary, 76, 2);

  const usedText = [
    'EXPERIENCE & EDUCATION // VERIFIED TRACK RECORD',
    'BACKGROUND & LEADERSHIP.',
    ...exp.flatMap((x) => [x.badge, x.role, x.org, x.location, x.summary]),
    ...edu.flatMap((x) => [x.degree, x.institution, x.period, x.score, x.focus]),
    config.metrics.languagesSpoken,
    '5 LANGUAGES SPOKEN',
  ].join(' ');

  const body = `
    <text x="46" y="42" fill="${t.brandSoft}" font-size="11" font-weight="700" letter-spacing="1.4" class="mono">• EXPERIENCE &amp; EDUCATION // VERIFIED TRACK RECORD</text>
    <text x="46" y="76" fill="${t.textPrimary}" font-size="24" font-weight="800" letter-spacing="1" class="orb">BACKGROUND &amp; LEADERSHIP.</text>

    <!-- Left Glass Panel: Work Experience -->
    <rect x="46" y="96" width="584" height="244" rx="12" fill="${t.glassCard}" stroke="${t.border}"/>
    <text x="68" y="122" fill="${t.cyanSoft}" font-size="11" font-weight="700" letter-spacing="1.2" class="mono">WORK EXPERIENCE</text>

    <!-- Work Item 1 -->
    <text x="68" y="148" fill="${t.textPrimary}" font-size="14" font-weight="700" class="orb">${esc(exp[0].role.toUpperCase())}</text>
    <text x="608" y="148" text-anchor="end" fill="${t.emeraldSoft}" font-size="10.5" font-weight="700" class="mono">${esc(exp[0].badge)}</text>
    <text x="68" y="167" fill="${t.brandSoft}" font-size="12" font-weight="600" class="sans">${esc(exp[0].org)} · ${esc(exp[0].location)}</text>
    ${e0Lines.map((l, i) => `<text x="68" y="${187 + i * 17}" fill="${t.textSecondary}" font-size="12.5" class="sans">${esc(l)}</text>`).join('')}

    <line x1="68" y1="220" x2="608" y2="220" stroke="${t.borderSubtle}"/>

    <!-- Work Item 2 -->
    <text x="68" y="244" fill="${t.textPrimary}" font-size="14" font-weight="700" class="orb">${esc(exp[1].role.toUpperCase())}</text>
    <text x="608" y="244" text-anchor="end" fill="${t.textMuted}" font-size="10.5" font-weight="700" class="mono">${esc(exp[1].badge)}</text>
    <text x="68" y="263" fill="${t.brandSoft}" font-size="12" font-weight="600" class="sans">${esc(exp[1].org)} · ${esc(exp[1].location)}</text>
    ${e1Lines.map((l, i) => `<text x="68" y="${283 + i * 17}" fill="${t.textSecondary}" font-size="12.5" class="sans">${esc(l)}</text>`).join('')}

    <!-- Right Glass Panel: Education & Spoken Languages -->
    <rect x="650" y="96" width="584" height="244" rx="12" fill="${t.glassCard}" stroke="${t.border}"/>
    <text x="672" y="122" fill="${t.cyanSoft}" font-size="11" font-weight="700" letter-spacing="1.2" class="mono">EDUCATION &amp; ACADEMIC HONORS</text>

    <!-- Edu 1 -->
    <text x="672" y="148" fill="${t.textPrimary}" font-size="13.5" font-weight="700" class="orb">${esc(edu[0].degree.toUpperCase())}</text>
    <rect x="1114" y="132" width="98" height="24" rx="6" fill="${t.brandBg}" stroke="${t.brandBorder}"/>
    <text x="1163" y="148" text-anchor="middle" fill="${t.brandSoft}" font-size="11" font-weight="700" class="mono">${esc(edu[0].score)}</text>
    <text x="672" y="168" fill="${t.brandSoft}" font-size="12" font-weight="600" class="sans">${esc(edu[0].institution)} (${esc(edu[0].period)})</text>
    <text x="672" y="187" fill="${t.textSecondary}" font-size="12.5" class="sans">${esc(edu[0].focus)}</text>

    <line x1="672" y1="204" x2="1212" y2="204" stroke="${t.borderSubtle}"/>

    <!-- Edu 2 -->
    <text x="672" y="229" fill="${t.textPrimary}" font-size="13.5" font-weight="700" class="orb">${esc(edu[1].degree.toUpperCase())}</text>
    <rect x="1114" y="213" width="98" height="24" rx="6" fill="${t.glassElevated}" stroke="${t.border}"/>
    <text x="1163" y="229" text-anchor="middle" fill="${t.textPrimary}" font-size="11" font-weight="700" class="mono">${esc(edu[1].score)}</text>
    <text x="672" y="249" fill="${t.brandSoft}" font-size="12" font-weight="600" class="sans">${esc(edu[1].institution)} (${esc(edu[1].period)})</text>
    <text x="672" y="268" fill="${t.textSecondary}" font-size="12.5" class="sans">${esc(edu[1].focus)}</text>

    <line x1="672" y1="286" x2="1212" y2="286" stroke="${t.borderSubtle}"/>
    <text x="672" y="308" fill="${t.textMuted}" font-size="10.5" font-weight="700" letter-spacing="1" class="mono">5 LANGUAGES SPOKEN</text>
    <text x="672" y="326" fill="${t.textPrimary}" font-size="12.5" font-weight="600" class="sans">${esc(config.metrics.languagesSpoken)}</text>
  `;

  return wrapCardSvg({
    id: 'about',
    width: 1280,
    height: 374,
    mode,
    usedText,
    fontFamilies: ['orbitron', 'mono', 'sans'],
    body,
  });
}

// ============================================================================
// 4. TECH STACK CARD (1280 x 304) — 8 x 2 Tile Grid
// ============================================================================
async function renderStackCard(mode) {
  const t = getTheme(mode);
  const stack = config.stack.slice(0, 16);
  const cols = 8;
  const tileW = 138;
  const tileH = 84;
  const gapX = 12;
  const gapY = 12;
  const startX = 46;
  const startY = 96;

  const tiles = stack
    .map((item, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = startX + col * (tileW + gapX);
      const y = startY + row * (tileH + gapY);
      const tint = getBrandTint(item.slug, item.customIcon, t.brandSoft, mode === 'dark');
      const iconSvg = renderIconSvg(item.slug, item.customIcon, x + tileW / 2 - 13, y + 14, 26, tint);
      const delay = ((col + row) * 0.18).toFixed(2);

      return `
        <g style="animation: tilePulse 5s ease-in-out ${delay}s infinite;">
          <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="11" fill="${t.glassCard}" stroke="${t.border}"/>
          ${iconSvg}
          <text x="${x + tileW / 2}" y="${y + 58}" text-anchor="middle" fill="${t.textPrimary}" font-size="12" font-weight="700" class="mono">${esc(item.name)}</text>
          <text x="${x + tileW / 2}" y="${y + 73}" text-anchor="middle" fill="${t.textMuted}" font-size="9.5" letter-spacing="0.6" class="mono">${esc(item.group.toUpperCase())}</text>
        </g>
      `;
    })
    .join('');

  const usedText = [
    'CORE ARSENAL // LANGUAGES, FRAMEWORKS & DEVOPS',
    'TECH STACK & TOOLING.',
    'ALSO: REST APIS · IPFS · OPENCV · POLYGON · ANDROID STUDIO',
    ...stack.flatMap((s) => [s.name, s.group.toUpperCase()]),
  ].join(' ');

  const body = `
    <text x="46" y="42" fill="${t.brandSoft}" font-size="11" font-weight="700" letter-spacing="1.4" class="mono">• CORE ARSENAL // LANGUAGES, FRAMEWORKS &amp; DEVOPS</text>
    <text x="46" y="76" fill="${t.textPrimary}" font-size="24" font-weight="800" letter-spacing="1" class="orb">TECH STACK &amp; TOOLING.</text>
    <text x="1234" y="74" text-anchor="end" fill="${t.textMuted}" font-size="11" font-weight="600" class="mono">ALSO: REST APIs · IPFS · OpenCV · Polygon</text>
    ${tiles}
  `;

  return wrapCardSvg({
    id: 'stack',
    width: 1280,
    height: 304,
    mode,
    usedText,
    fontFamilies: ['orbitron', 'mono'],
    body,
  });
}

// ============================================================================
// 5. SECTION HEADING CARDS (1280 x 108)
// ============================================================================
async function renderSectionHeadingCard(id, eyebrow, title, mode) {
  const t = getTheme(mode);
  const pillW = Math.min(460, Math.max(280, eyebrow.length * 8 + 44));
  const pillX = (1280 - pillW) / 2;

  const body = `
    <rect x="${pillX}" y="18" width="${pillW}" height="26" rx="13" fill="${t.glassCard}" stroke="${t.border}"/>
    <circle cx="${pillX + 16}" cy="31" r="3.5" fill="${t.brandSoft}" class="dot-pulse"/>
    <text x="${pillX + 28}" y="35" fill="${t.textSecondary}" font-size="10.5" font-weight="700" letter-spacing="1.1" class="mono">${esc(eyebrow)}</text>
    <text x="640" y="82" text-anchor="middle" fill="${t.textPrimary}" font-size="28" font-weight="800" letter-spacing="1.2" class="orb">${esc(title)}</text>
  `;

  return wrapCardSvg({
    id,
    width: 1280,
    height: 108,
    mode,
    usedText: `${eyebrow} ${title}`,
    fontFamilies: ['orbitron', 'mono'],
    body,
  });
}

// ============================================================================
// 6. INDIVIDUAL PROJECT CARD (630 x 266) — Portfolio Grid Style
// ============================================================================
async function renderProjectCard(project, idx, mode) {
  const t = getTheme(mode);
  const descLines = wrapLines(project.description, 72, 2);
  const visColor = project.repoUrl ? t.emeraldSoft : t.brandSoft;
  const visBg = project.repoUrl ? t.emeraldBg : t.brandBg;
  const visBorder = project.repoUrl ? t.emeraldBorder : t.brandBorder;

  // Compute tag pills sequentially along bottom left
  let tagCursorX = 28;
  const tagNodes = project.tags
    .slice(0, 4)
    .map((tag) => {
      const w = Math.max(54, tag.length * 7.4 + 20);
      if (tagCursorX + w > 420) return '';
      const node = `
        <rect x="${tagCursorX}" y="206" width="${w}" height="26" rx="6" fill="${t.glassElevated}" stroke="${t.border}"/>
        <text x="${tagCursorX + w / 2}" y="223" text-anchor="middle" fill="${t.textSecondary}" font-size="10.5" font-weight="600" class="mono">${esc(tag)}</text>
      `;
      tagCursorX += w + 8;
      return node;
    })
    .join('');

  const catW = Math.max(120, project.category.length * 7.2 + 24);
  const hostText = project.host.toUpperCase();
  const hostW = Math.max(70, hostText.length * 7.2 + 22);
  const visText = project.visibility.toUpperCase();
  const visW = Math.max(88, visText.length * 7.2 + 22);

  const usedText = [
    project.category.toUpperCase(),
    hostText,
    visText,
    project.title,
    project.subtitle.toUpperCase(),
    ...descLines,
    ...project.tags,
    'LIVE DEMO ↗',
  ].join(' ');

  const body = `
    <!-- Top Badges Bar -->
    <rect x="28" y="24" width="${catW}" height="24" rx="6" fill="${t.glassCard}" stroke="${t.border}"/>
    <text x="${28 + catW / 2}" y="40" text-anchor="middle" fill="${t.cyanSoft}" font-size="10" font-weight="700" letter-spacing="0.7" class="mono">${esc(project.category.toUpperCase())}</text>

    <rect x="${602 - hostW - visW - 8}" y="24" width="${hostW}" height="24" rx="6" fill="${t.glassCard}" stroke="${t.border}"/>
    <text x="${602 - visW - 8 - hostW / 2}" y="40" text-anchor="middle" fill="${t.textSecondary}" font-size="10" font-weight="700" class="mono">${esc(hostText)}</text>

    <rect x="${602 - visW}" y="24" width="${visW}" height="24" rx="6" fill="${visBg}" stroke="${visBorder}"/>
    <text x="${602 - visW / 2}" y="40" text-anchor="middle" fill="${visColor}" font-size="10" font-weight="700" class="mono">${esc(visText)}</text>

    <!-- Orbitron Title + Mono Subtitle -->
    <text x="28" y="84" fill="${t.textPrimary}" font-size="19.5" font-weight="800" letter-spacing="0.8" class="orb">${esc(project.title)}</text>
    <text x="28" y="106" fill="${t.brandSoft}" font-size="11" font-weight="700" letter-spacing="0.6" class="mono">${esc(project.subtitle.toUpperCase())}</text>

    <!-- Description Lines -->
    ${descLines
      .map(
        (l, i) =>
          `<text x="28" y="${138 + i * 20}" fill="${t.textSecondary}" font-size="13.5" class="sans">${esc(l)}</text>`
      )
      .join('')}

    <line x1="28" y1="190" x2="602" y2="190" stroke="${t.borderSubtle}"/>

    <!-- Bottom Tech Pills + Live CTA -->
    ${tagNodes}
    <rect x="470" y="204" width="132" height="30" rx="8" fill="${t.ctaBg}"/>
    <text x="536" y="223" text-anchor="middle" fill="${t.ctaText}" font-size="11" font-weight="700" letter-spacing="0.6" class="mono">LIVE DEMO ↗</text>
  `;

  return wrapCardSvg({
    id: `project-${idx + 1}`,
    width: 630,
    height: 256,
    mode,
    usedText,
    fontFamilies: ['orbitron', 'mono', 'sans'],
    body,
  });
}

// ============================================================================
// 7. VERIFIED CREDENTIAL / SKILL BADGE CARD (630 x 154)
// ============================================================================
async function renderCertCard(cert, idx, mode) {
  const t = getTheme(mode);
  const titleLines = wrapLines(cert.title, 31, 2);
  const iconSlug = cert.icon === 'anthropic' || cert.icon === 'googlecloud' ? cert.icon : '';
  const iconSvg = renderIconSvg(iconSlug, cert.icon, 36, 39, 30, cert.accent);

  const usedText = [
    cert.issuer.toUpperCase(),
    cert.date,
    ...titleLines,
    cert.badgeType,
    'VERIFY CREDENTIAL ↗',
  ].join(' ');

  const body = `
    <!-- Emblem Box -->
    <rect x="24" y="26" width="54" height="54" rx="12" fill="${t.glassElevated}" stroke="${cert.accent}" stroke-opacity="0.55" stroke-width="1.3"/>
    ${iconSvg}

    <!-- Issuer + Date -->
    <text x="94" y="39" fill="${t.textMuted}" font-size="10.5" font-weight="700" letter-spacing="0.8" class="mono">${esc(cert.issuer.toUpperCase())} • ${esc(cert.date)}</text>

    <!-- Orbitron Credential Title -->
    ${titleLines
      .map(
        (l, i) =>
          `<text x="94" y="${65 + i * 22}" fill="${t.textPrimary}" font-size="15.5" font-weight="700" letter-spacing="0.5" class="orb">${esc(l)}</text>`
      )
      .join('')}

    <line x1="24" y1="106" x2="606" y2="106" stroke="${t.borderSubtle}"/>

    <!-- Footer Pill + Verify CTA -->
    <rect x="24" y="116" width="168" height="24" rx="6" fill="${t.brandBg}" stroke="${t.brandBorder}"/>
    <text x="108" y="132" text-anchor="middle" fill="${t.brandSoft}" font-size="10" font-weight="700" letter-spacing="0.6" class="mono">${esc(cert.badgeType)}</text>

    <text x="604" y="132" text-anchor="end" fill="${t.cyanSoft}" font-size="11" font-weight="700" letter-spacing="0.7" class="mono">VIEW CREDENTIAL ↗</text>
  `;

  return wrapCardSvg({
    id: `cert-${idx + 1}`,
    width: 630,
    height: 154,
    mode,
    usedText,
    fontFamilies: ['orbitron', 'mono'],
    body,
  });
}

// ============================================================================
// 8. STATS TELEMETRY CARD (630 x 320)
// ============================================================================
async function renderStatsCard(gh, mode) {
  const t = getTheme(mode);
  const rows = [
    { label: 'COMMITS (1YR)', value: gh.stats.commits, color: t.brandSoft },
    { label: 'PULL REQUESTS', value: gh.stats.pullRequests, color: t.cyanSoft },
    { label: 'ISSUES', value: gh.stats.issues, color: t.emeraldSoft },
    { label: 'STARS EARNED', value: gh.stats.stars, color: t.amber },
    { label: 'PUBLIC REPOS', value: gh.stats.repos, color: t.brand },
  ];
  const maxVal = Math.max(1, ...rows.map((r) => r.value));
  const barMaxW = 330;

  const barsSvg = rows
    .map((r, i) => {
      const y = 96 + i * 40;
      const ratio = r.value === 0 ? 0.04 : Math.max(0.08, Math.log10(r.value + 1) / Math.log10(maxVal + 1));
      const fillW = Math.round(barMaxW * ratio);
      return `
        <text x="28" y="${y + 18}" fill="${t.textSecondary}" font-size="11.5" font-weight="700" letter-spacing="0.8" class="mono">${esc(r.label)}</text>
        <rect x="184" y="${y + 5}" width="${barMaxW}" height="16" rx="5" fill="${t.glassElevated}" stroke="${t.borderSubtle}"/>
        <rect x="184" y="${y + 5}" width="${fillW}" height="16" rx="5" fill="${r.color}"/>
        <text x="602" y="${y + 19}" text-anchor="end" fill="${t.textPrimary}" font-size="16" font-weight="800" class="orb">${r.value}</text>
      `;
    })
    .join('');

  const sampleBadge = gh.isSample
    ? `<rect x="498" y="28" width="104" height="22" rx="6" fill="${t.glassElevated}" stroke="${t.border}"/><text x="550" y="43" text-anchor="middle" fill="${t.amber}" font-size="10" font-weight="700" class="mono">SAMPLE DATA</text>`
    : `<rect x="518" y="28" width="84" height="22" rx="6" fill="${t.emeraldBg}" stroke="${t.emeraldBorder}"/><text x="560" y="43" text-anchor="middle" fill="${t.emeraldSoft}" font-size="10" font-weight="700" class="mono">LIVE API</text>`;

  const body = `
    <text x="28" y="38" fill="${t.brandSoft}" font-size="10.5" font-weight="700" letter-spacing="1.2" class="mono">• GRAPHQL TELEMETRY</text>
    <text x="28" y="68" fill="${t.textPrimary}" font-size="21" font-weight="800" letter-spacing="0.9" class="orb">GITHUB STATS.</text>
    ${sampleBadge}
    ${barsSvg}
  `;

  return wrapCardSvg({
    id: 'stats',
    width: 630,
    height: 316,
    mode,
    usedText: `GRAPHQL TELEMETRY GITHUB STATS LIVE API SAMPLE DATA ${rows.map((r) => `${r.label} ${r.value}`).join(' ')}`,
    fontFamilies: ['orbitron', 'mono'],
    body,
  });
}

// ============================================================================
// 9. LANGUAGES DISTRIBUTION CARD (630 x 316) — 10x10 Matrix + Legend
// ============================================================================
async function renderLanguagesCard(gh, mode) {
  const t = getTheme(mode);
  const topLangs = (gh.languages || []).slice(0, 5);
  const assigned = topLangs.reduce((sum, l) => sum + (l.percent || 0), 0);
  if (topLangs.length && assigned < 100) {
    topLangs[0] = { ...topLangs[0], percent: topLangs[0].percent + (100 - assigned) };
  }

  const cells = [];
  for (const lang of topLangs) {
    for (let k = 0; k < (lang.percent || 0) && cells.length < 100; k += 1) {
      cells.push(lang.color);
    }
  }
  while (cells.length < 100) cells.push(t.chipBg);

  const sq = 16;
  const gap = 3.5;
  const ox = 28;
  const oy = 96;
  const matrixSvg = cells
    .map((fill, idx) => {
      const col = idx % 10;
      const row = Math.floor(idx / 10);
      return `<rect x="${(ox + col * (sq + gap)).toFixed(1)}" y="${(oy + row * (sq + gap)).toFixed(1)}" width="${sq}" height="${sq}" rx="3.5" fill="${fill}"/>`;
    })
    .join('');

  const legendSvg = topLangs
    .map((lang, i) => {
      const y = 104 + i * 38;
      return `
        <circle cx="258" cy="${y + 8}" r="5.5" fill="${lang.color}"/>
        <text x="274" y="${y + 13}" fill="${t.textPrimary}" font-size="13.5" font-weight="600" class="sans">${esc(lang.name)}</text>
        <text x="602" y="${y + 13}" text-anchor="end" fill="${t.textPrimary}" font-size="14" font-weight="700" class="orb">${lang.percent}%</text>
        <rect x="274" y="${y + 21}" width="328" height="5" rx="2.5" fill="${t.glassElevated}"/>
        <rect x="274" y="${y + 21}" width="${Math.max(8, Math.round((328 * lang.percent) / 100))}" height="5" rx="2.5" fill="${lang.color}"/>
      `;
    })
    .join('');

  const sampleBadge = gh.isSample
    ? `<rect x="498" y="28" width="104" height="22" rx="6" fill="${t.glassElevated}" stroke="${t.border}"/><text x="550" y="43" text-anchor="middle" fill="${t.amber}" font-size="10" font-weight="700" class="mono">SAMPLE DATA</text>`
    : `<rect x="518" y="28" width="84" height="22" rx="6" fill="${t.emeraldBg}" stroke="${t.emeraldBorder}"/><text x="560" y="43" text-anchor="middle" fill="${t.emeraldSoft}" font-size="10" font-weight="700" class="mono">100 UNITS</text>`;

  const body = `
    <text x="28" y="38" fill="${t.brandSoft}" font-size="10.5" font-weight="700" letter-spacing="1.2" class="mono">• CODEBASE COMPOSITION</text>
    <text x="28" y="68" fill="${t.textPrimary}" font-size="21" font-weight="800" letter-spacing="0.9" class="orb">TOP LANGUAGES.</text>
    ${sampleBadge}
    ${matrixSvg}
    ${legendSvg}
  `;

  return wrapCardSvg({
    id: 'languages',
    width: 630,
    height: 316,
    mode,
    usedText: `CODEBASE COMPOSITION TOP LANGUAGES SAMPLE DATA 100 UNITS ${topLangs.map((l) => `${l.name} ${l.percent}%`).join(' ')}`,
    fontFamilies: ['orbitron', 'mono', 'sans'],
    body,
  });
}

// ============================================================================
// 10. CONTRIBUTION GRAPH & STREAK CARD (1280 x 284)
// ============================================================================
async function renderStreakCard(gh, mode) {
  const t = getTheme(mode);
  const weeks = (gh.calendar?.weeks || []).slice(-53);
  const sq = 13.5;
  const gap = 3.2;
  const ox = 336;
  const oy = 96;

  const levelMap = {
    NONE: t.heatmap[0],
    FIRST_QUARTILE: t.heatmap[1],
    SECOND_QUARTILE: t.heatmap[2],
    THIRD_QUARTILE: t.heatmap[3],
    FOURTH_QUARTILE: t.heatmap[4],
  };

  const longestStart = gh.streaks?.longest?.start;
  const longestEnd = gh.streaks?.longest?.end;

  const squaresSvg = weeks
    .map((week, wIdx) =>
      (week.contributionDays || [])
        .map((day, dIdx) => {
          const x = (ox + wIdx * (sq + gap)).toFixed(1);
          const y = (oy + dIdx * (sq + gap)).toFixed(1);
          const inLongest = longestStart && longestEnd && day.date >= longestStart && day.date <= longestEnd;
          const fill = inLongest ? t.cyanSoft : levelMap[day.contributionLevel] || t.heatmap[0];
          const stroke = inLongest ? ` stroke="${t.textPrimary}" stroke-opacity="0.35" stroke-width="0.7"` : '';
          return `<rect x="${x}" y="${y}" width="${sq}" height="${sq}" rx="3"${stroke} fill="${fill}"/>`;
        })
        .join('')
    )
    .join('');

  const kpis = [
    { label: 'TOTAL CONTRIBUTIONS', val: `${gh.calendar?.totalContributions ?? gh.stats.totalContributions}`, sub: 'Last 52 weeks', y: 96 },
    { label: 'CURRENT STREAK', val: `${gh.streaks?.current?.count ?? 0}d`, sub: fmtDateRange(gh.streaks?.current), y: 158 },
    { label: 'LONGEST STREAK', val: `${gh.streaks?.longest?.count ?? 0}d`, sub: fmtDateRange(gh.streaks?.longest), y: 220, highlight: true },
  ];

  const kpiSvg = kpis
    .map(
      (k) => `
      <rect x="46" y="${k.y}" width="260" height="52" rx="10" fill="${t.glassCard}" stroke="${k.highlight ? t.cyanSoft : t.border}"/>
      <text x="62" y="${k.y + 20}" fill="${k.highlight ? t.cyanSoft : t.textMuted}" font-size="9.5" font-weight="700" letter-spacing="0.8" class="mono">${esc(k.label)}</text>
      <text x="62" y="${k.y + 40}" fill="${t.textSecondary}" font-size="10.5" class="sans">${esc(k.sub)}</text>
      <text x="292" y="${k.y + 37}" text-anchor="end" fill="${k.highlight ? t.cyanSoft : t.textPrimary}" font-size="20" font-weight="800" class="orb">${esc(k.val)}</text>
    `
    )
    .join('');

  const sampleBadge = gh.isSample
    ? `<rect x="1128" y="34" width="106" height="24" rx="6" fill="${t.glassElevated}" stroke="${t.border}"/><text x="1181" y="50" text-anchor="middle" fill="${t.amber}" font-size="10" font-weight="700" class="mono">SAMPLE DATA</text>`
    : `<rect x="1084" y="34" width="150" height="24" rx="6" fill="${t.emeraldBg}" stroke="${t.emeraldBorder}"/><text x="1159" y="50" text-anchor="middle" fill="${t.emeraldSoft}" font-size="10" font-weight="700" class="mono">PRIVATE + PUBLIC</text>`;

  const body = `
    <text x="46" y="42" fill="${t.brandSoft}" font-size="11" font-weight="700" letter-spacing="1.4" class="mono">• CONSISTENCY &amp; HEATMAP // 52 WEEKS</text>
    <text x="46" y="74" fill="${t.textPrimary}" font-size="23" font-weight="800" letter-spacing="1" class="orb">CONTRIBUTION ACTIVITY.</text>
    ${sampleBadge}
    ${kpiSvg}
    <rect x="322" y="88" width="912" height="148" rx="12" fill="${t.glassCard}" stroke="${t.border}"/>
    ${squaresSvg}
    <text x="336" y="256" fill="${t.textMuted}" font-size="10.5" class="mono">HIGHLIGHTED CYAN SQUARES: LONGEST STREAK WINDOW</text>
    <text x="1096" y="256" text-anchor="end" fill="${t.textMuted}" font-size="10.5" class="mono">LESS</text>
    ${t.heatmap.map((c, idx) => `<rect x="${1104 + idx * 14}" y="246" width="11" height="11" rx="2.5" fill="${c}"/>`).join('')}
    <text x="1182" y="256" fill="${t.textMuted}" font-size="10.5" class="mono">MORE</text>
  `;

  return wrapCardSvg({
    id: 'streak',
    width: 1280,
    height: 288,
    mode,
    usedText: `CONSISTENCY HEATMAP CONTRIBUTION ACTIVITY SAMPLE DATA PRIVATE PUBLIC HIGHLIGHTED CYAN SQUARES LONGEST STREAK WINDOW LESS MORE ${kpis.map((k) => `${k.label} ${k.val} ${k.sub}`).join(' ')}`,
    fontFamilies: ['orbitron', 'mono', 'sans'],
    body,
  });
}

// ============================================================================
// 11. FOOTER CARD (1280 x 106)
// ============================================================================
async function renderFooterCard(mode) {
  const t = getTheme(mode);
  const textA = '❯ "Committed to applying technical expertise and problem-solving skills to real-world challenges."';
  const textB = 'SYSTEM ONLINE • AUTO LIGHT/DARK THEME';

  const body = `
    <text x="46" y="46" fill="${t.textPrimary}" font-size="14" font-weight="600" class="sans">${esc(textA)}</text>
    <text x="46" y="76" fill="${t.textMuted}" font-size="11" letter-spacing="0.9" class="mono">© 2026 VIPIN B B · PORTFOLIO DESIGN SYSTEM // KUSHALNAGAR, KARNATAKA</text>
    <rect x="920" y="34" width="314" height="36" rx="9" fill="${t.glassCard}" stroke="${t.border}"/>
    <circle cx="940" cy="52" r="4" fill="${t.emeraldSoft}" class="dot-pulse"/>
    <text x="954" y="56" fill="${t.emeraldSoft}" font-size="11" font-weight="700" letter-spacing="0.8" class="mono">${esc(textB)}</text>
  `;

  return wrapCardSvg({
    id: 'footer',
    width: 1280,
    height: 106,
    mode,
    usedText: `${textA} ${textB} © 2026 VIPIN B B · PORTFOLIO DESIGN SYSTEM // KUSHALNAGAR, KARNATAKA`,
    fontFamilies: ['mono', 'sans'],
    body,
  });
}

// ============================================================================
// README + LOCAL PREVIEW GENERATOR
// ============================================================================
function pictureTag(cardBase, alt, width) {
  return `<picture><source media="(prefers-color-scheme: dark)" srcset="./profile/cards/${cardBase}-dark.svg"><source media="(prefers-color-scheme: light)" srcset="./profile/cards/${cardBase}-light.svg"><img alt="${esc(alt)}" src="./profile/cards/${cardBase}-dark.svg" width="${width}"></picture>`;
}

function buildReadme() {
  const linkTags = config.links
    .map(
      (link, idx) =>
        `<a href="${esc(link.url)}">${pictureTag(`link-${idx + 1}`, `${link.label}: ${link.sublabel}`, '24%')}</a>`
    )
    .join('\n  ');

  const projectRows = [];
  for (let i = 0; i < config.projects.length; i += 2) {
    const pair = config.projects.slice(i, i + 2);
    const rowHtml = pair
      .map(
        (proj, offset) =>
          `<a href="${esc(proj.liveUrl)}">${pictureTag(`project-${i + offset + 1}`, `${proj.title} — ${proj.subtitle}`, '49%')}</a>`
      )
      .join('\n  ');
    projectRows.push(`<p align="center">\n  ${rowHtml}\n</p>`);
  }

  const certRows = [];
  for (let i = 0; i < config.certifications.length; i += 2) {
    const pair = config.certifications.slice(i, i + 2);
    const rowHtml = pair
      .map(
        (cert, offset) =>
          `<a href="${esc(cert.verifyUrl)}">${pictureTag(`cert-${i + offset + 1}`, `${cert.fullTitle} — ${cert.issuer}`, '49%')}</a>`
      )
      .join('\n  ');
    certRows.push(`<p align="center">\n  ${rowHtml}\n</p>`);
  }

  const indexRows = config.projects
    .map((proj) => {
      const repoCell = proj.repoUrl ? `[Code](${proj.repoUrl})` : `*${proj.visibility}*`;
      const stackCell = proj.tags.map((t) => `\`${t}\``).join(' ');
      return `| **${proj.title}** | ${proj.subtitle} | ${stackCell} | [Live Demo](${proj.liveUrl}) | ${repoCell} |`;
    })
    .join('\n');

  const certTableRows = config.certifications
    .map((c) => `| **${c.fullTitle}** | ${c.issuer} | ${c.date} | [Verify Credential](${c.verifyUrl}) |`)
    .join('\n');

  return `<p align="center">
  ${pictureTag('hero', `${config.name} — Software Developer & MCA Graduate Portfolio Hero`, '100%')}
</p>

<p align="center">
  ${linkTags}
</p>

<p align="center">
  ${pictureTag('about', 'Experience at Promenant Innovation Labs & India Post, Education & Languages', '100%')}
</p>

<p align="center">
  ${pictureTag('stack', 'Core Tech Stack & Engineering Tooling', '100%')}
</p>

<p align="center">
  ${pictureTag('projects-heading', 'Featured Engineering Projects', '100%')}
</p>

${projectRows.join('\n\n')}

<details>
<summary><strong>Quick Links: Live Demos &amp; Open-Source Repositories (All 8 Projects)</strong></summary>

<br>

| Project | Highlight | Stack | Live | Repository |
| :--- | :--- | :--- | :---: | :---: |
${indexRows}

</details>

<p align="center">
  ${pictureTag('certs-heading', 'Verified Certifications & Skill Badges', '100%')}
</p>

${certRows.join('\n\n')}

<details>
<summary><strong>Credential Verification Table &amp; Google Cloud Profile</strong></summary>

<br>

| Credential | Issuer | Earned | Verification |
| :--- | :--- | :---: | :---: |
${certTableRows}

> Google Cloud Skills Public Profile: [vipin-dev3 Public Profile](https://www.skills.google/public_profiles/13b98af3-7825-4eff-a7dd-e2d66bd0b571) *(Bronze League · 738 points)*

</details>

<p align="center">
  ${pictureTag('stats', 'GitHub Live GraphQL Stats', '49%')}
  ${pictureTag('languages', 'Top Programming Languages Distribution', '49%')}
</p>

<p align="center">
  ${pictureTag('streak', '52-Week GitHub Contribution Graph and Streak', '100%')}
</p>

<p align="center">
  ${pictureTag('footer', 'Vipin B B GitHub Profile Footer', '100%')}
</p>
`;
}

function buildPreviewHtml() {
  const sections = [
    ['hero', '100%'],
    ['links', '24%'],
    ['about', '100%'],
    ['stack', '100%'],
    ['projects-heading', '100%'],
    ...Array.from({ length: Math.ceil(config.projects.length / 2) }, (_, r) => [`proj-row-${r}`, 'pair', r]),
    ['certs-heading', '100%'],
    ...Array.from({ length: Math.ceil(config.certifications.length / 2) }, (_, r) => [`cert-row-${r}`, 'certpair', r]),
    ['stats-pair', 'statspair'],
    ['streak', '100%'],
    ['footer', '100%'],
  ];

  function renderPane(mode) {
    return sections
      .map((entry) => {
        if (entry[0] === 'links') {
          return `<div class="row">${config.links
            .map((_, i) => `<img src="./cards/link-${i + 1}-${mode}.svg" style="width:24%">`)
            .join('')}</div>`;
        }
        if (entry[1] === 'pair') {
          const r = entry[2];
          return `<div class="row">${[0, 1]
            .map((o) =>
              config.projects[r * 2 + o]
                ? `<img src="./cards/project-${r * 2 + o + 1}-${mode}.svg" style="width:49%">`
                : ''
            )
            .join('')}</div>`;
        }
        if (entry[1] === 'certpair') {
          const r = entry[2];
          return `<div class="row">${[0, 1]
            .map((o) =>
              config.certifications[r * 2 + o]
                ? `<img src="./cards/cert-${r * 2 + o + 1}-${mode}.svg" style="width:49%">`
                : ''
            )
            .join('')}</div>`;
        }
        if (entry[1] === 'statspair') {
          return `<div class="row"><img src="./cards/stats-${mode}.svg" style="width:49%"><img src="./cards/languages-${mode}.svg" style="width:49%"></div>`;
        }
        return `<img src="./cards/${entry[0]}-${mode}.svg" style="width:100%">`;
      })
      .join('\n');
  }

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${esc(config.name)} — Portfolio-Themed GitHub Profile Preview</title>
<style>
  body { margin: 0; font-family: system-ui, sans-serif; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; }
  .col { padding: 20px 24px; display: flex; flex-direction: column; gap: 10px; }
  .dark { background: #0d1117; color: #e6edf3; }
  .light { background: #ffffff; color: #1f2328; border-left: 1px solid #d0d7de; }
  .col > h2 { margin: 0 0 8px; font-size: 13px; text-transform: uppercase; letter-spacing: 0.08em; opacity: 0.7; }
  .row { display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
  img { display: block; border-radius: 12px; }
</style>
</head>
<body>
  <div class="grid">
    <div class="col dark"><h2>Dark Mode (#0d1117)</h2>${renderPane('dark')}</div>
    <div class="col light"><h2>Light Mode (#ffffff)</h2>${renderPane('light')}</div>
  </div>
</body>
</html>\n`;
}

function validateSvg(svg, filename) {
  if (!svg.startsWith('<svg ') || !svg.trimEnd().endsWith('</svg>')) {
    throw new Error(`Invalid SVG root in ${filename}`);
  }
  const openCount = (svg.match(/<svg[\s>]/g) || []).length;
  const closeCount = (svg.match(/<\/svg>/g) || []).length;
  if (openCount !== 1 || closeCount !== 1) {
    throw new Error(`Unbalanced <svg> tags in ${filename}`);
  }
}

async function main() {
  if (fs.existsSync(cardsDir)) {
    for (const old of fs.readdirSync(cardsDir)) {
      if (old.endsWith('.svg')) fs.unlinkSync(path.join(cardsDir, old));
    }
  } else {
    fs.mkdirSync(cardsDir, { recursive: true });
  }

  const gh = loadGithubData();
  const tasks = [];

  for (const mode of ['dark', 'light']) {
    tasks.push({ name: `hero-${mode}.svg`, promise: renderHeroCard(mode) });
    config.links.forEach((link, idx) =>
      tasks.push({ name: `link-${idx + 1}-${mode}.svg`, promise: renderLinkCard(link, idx, mode) })
    );
    tasks.push({ name: `about-${mode}.svg`, promise: renderAboutCard(mode) });
    tasks.push({ name: `stack-${mode}.svg`, promise: renderStackCard(mode) });
    tasks.push({
      name: `projects-heading-${mode}.svg`,
      promise: renderSectionHeadingCard(
        'projects-heading',
        `PROOF OF WORK // 0${config.projects.length} PRODUCTION BUILDS`,
        'FEATURED ENGINEERING PROJECTS.',
        mode
      ),
    });
    config.projects.forEach((proj, idx) =>
      tasks.push({ name: `project-${idx + 1}-${mode}.svg`, promise: renderProjectCard(proj, idx, mode) })
    );
    tasks.push({
      name: `certs-heading-${mode}.svg`,
      promise: renderSectionHeadingCard(
        'certs-heading',
        'VERIFIED CREDENTIALS // AI, CLOUD & SECURITY',
        'CERTIFICATIONS & SKILL BADGES.',
        mode
      ),
    });
    config.certifications.forEach((cert, idx) =>
      tasks.push({ name: `cert-${idx + 1}-${mode}.svg`, promise: renderCertCard(cert, idx, mode) })
    );
    tasks.push({ name: `stats-${mode}.svg`, promise: renderStatsCard(gh, mode) });
    tasks.push({ name: `languages-${mode}.svg`, promise: renderLanguagesCard(gh, mode) });
    tasks.push({ name: `streak-${mode}.svg`, promise: renderStreakCard(gh, mode) });
    tasks.push({ name: `footer-${mode}.svg`, promise: renderFooterCard(mode) });
  }

  const results = await Promise.all(
    tasks.map(async (t) => {
      const svg = await t.promise;
      validateSvg(svg, t.name);
      fs.writeFileSync(path.join(cardsDir, t.name), svg, 'utf8');
      return t.name;
    })
  );

  fs.writeFileSync(path.join(rootDir, 'README.md'), buildReadme(), 'utf8');
  fs.writeFileSync(path.join(__dirname, 'preview.html'), buildPreviewHtml(), 'utf8');
  console.log(`Generated ${results.length} validated Portfolio-themed SVG cards in profile/cards`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
