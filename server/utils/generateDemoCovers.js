const fs = require('fs');
const path = require('path');

const DEMO_DIR = path.join(__dirname, '..', 'uploads', 'demo');

const escapeXml = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const wrapTitle = (title, maxChars = 16) => {
  const words = title.split(' ');
  const lines = [];
  let current = '';
  for (const word of words) {
    if ((current + ' ' + word).trim().length <= maxChars) {
      current = (current + ' ' + word).trim();
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 4);
};

const PALETTES = [
  { bg: '#174C3C', accent: '#A8C5A0', stripe: '#226B55' },
  { bg: '#1F3A52', accent: '#B8D4E3', stripe: '#2D5477' },
  { bg: '#2C4A3E', accent: '#D9E5D6', stripe: '#3D6555' },
  { bg: '#4A2C3B', accent: '#E5CBD6', stripe: '#663D52' },
  { bg: '#3B4229', accent: '#D2DCBA', stripe: '#535D3A' },
];

const ensureDemoCovers = (books) => {
  fs.mkdirSync(DEMO_DIR, { recursive: true });

  books.forEach((book, idx) => {
    const palette = PALETTES[idx % PALETTES.length];
    const filename = `${book.slug}.svg`;
    const filepath = path.join(DEMO_DIR, filename);

    const lines = wrapTitle(book.title, 15);
    const titleTextElements = lines
      .map(
        (line, i) =>
          `<text x="38" y="${128 + i * 28}" fill="#F8F7F0" font-family="Georgia, serif" font-size="21" font-weight="bold">${escapeXml(
            line
          )}</text>`
      )
      .join('\n    ');

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="420" viewBox="0 0 320 420">
  <defs>
    <linearGradient id="g${idx}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${palette.bg}" />
      <stop offset="100%" stop-color="${palette.stripe}" />
    </linearGradient>
  </defs>
  <rect width="320" height="420" rx="10" fill="url(#g${idx})" />
  <rect x="0" y="0" width="22" height="420" fill="#0D2C22" opacity="0.45" />
  <rect x="38" y="34" width="244" height="28" rx="14" fill="${palette.accent}" opacity="0.22" />
  <text x="50" y="53" fill="${palette.accent}" font-family="Arial, sans-serif" font-size="11" font-weight="700" letter-spacing="1">${escapeXml(
      book.category.toUpperCase()
    )}</text>
  <line x1="38" y1="86" x2="282" y2="86" stroke="${palette.accent}" stroke-width="1.5" opacity="0.5" />
  ${titleTextElements}
  <line x1="38" y1="265" x2="120" y2="265" stroke="${palette.accent}" stroke-width="3" rx="2" />
  <text x="38" y="294" fill="#E8ECE9" font-family="Arial, sans-serif" font-size="14" font-weight="600">${escapeXml(
    book.author
  )}</text>
  <text x="38" y="318" fill="${palette.accent}" font-family="Arial, sans-serif" font-size="12">${escapeXml(
    book.semester || 'Academic Edition'
  )}</text>
  <rect x="38" y="356" width="244" height="36" rx="6" fill="#0F2920" opacity="0.45" />
  <text x="52" y="379" fill="#F8F7F0" font-family="Arial, sans-serif" font-size="12" font-weight="700">REBOOK DEMO EDITION</text>
</svg>`;

    fs.writeFileSync(filepath, svg, 'utf8');
  });
};

module.exports = { ensureDemoCovers };
