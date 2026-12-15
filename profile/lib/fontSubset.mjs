import fs from 'node:fs';
import { createRequire } from 'node:module';
import subsetFont from 'subset-font';

const require = createRequire(import.meta.url);

const regularFontPath = require.resolve(
  '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2'
);
const boldFontPath = require.resolve(
  '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff2'
);

const regularBuffer = fs.readFileSync(regularFontPath);
const boldBuffer = fs.readFileSync(boldFontPath);

/**
 * Subsets JetBrains Mono (400 & 700) to only the unique glyphs rendered inside a single SVG card
 * and returns a base64 @font-face CSS block.
 */
export async function buildEmbeddedFontCss(cardText) {
  const uniqueChars = [...new Set(String(cardText || '') + ' 0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz.:/-_()•→%#+')].join('');

  const [subRegular, subBold] = await Promise.all([
    subsetFont(regularBuffer, uniqueChars, { targetFormat: 'woff2' }),
    subsetFont(boldBuffer, uniqueChars, { targetFormat: 'woff2' }),
  ]);

  return `
    @font-face {
      font-family: 'JetBrains Mono';
      font-style: normal;
      font-weight: 400;
      src: url("data:font/woff2;base64,${Buffer.from(subRegular).toString('base64')}") format('woff2');
    }
    @font-face {
      font-family: 'JetBrains Mono';
      font-style: normal;
      font-weight: 700;
      src: url("data:font/woff2;base64,${Buffer.from(subBold).toString('base64')}") format('woff2');
    }
  `;
}
