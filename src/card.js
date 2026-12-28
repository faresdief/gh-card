// Renders the profile card as a standalone SVG (no fonts or images loaded from outside).

const WIDTH = 880;
const PAD = 32;

const THEME = {
  bg: '#0d1117',
  border: '#30363d',
  title: '#e6edf3',
  muted: '#8b949e',
  accent: '#58a6ff',
  star: '#d29922',
  bar: '#21262d',
};

const SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";
const MONO = "ui-monospace,SFMono-Regular,'SF Mono',Menlo,Consolas,monospace";

function esc(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// Rough text width: good enough to truncate on, and it never overflows the card.
function textWidth(text, size, mono = false) {
  return String(text).length * size * (mono ? 0.6 : 0.55);
}

function fit(text, maxWidth, size, mono = false) {
  const value = String(text).replace(/\s+/g, ' ').trim();
  if (textWidth(value, size, mono) <= maxWidth) return value;
  const maxChars = Math.max(1, Math.floor(maxWidth / (size * (mono ? 0.6 : 0.55))) - 1);
  return `${value.slice(0, maxChars).trimEnd()}\u2026`;
}

function wrap(text, maxWidth, size) {
  const words = String(text).replace(/\s+/g, ' ').trim().split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (textWidth(next, size) > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function formatAge(days) {
  if (days < 365) return `${Math.round(days / 30)} mo`;
  const years = days / 365;
  return `${years >= 10 ? Math.round(years) : years.toFixed(1).replace(/\.0$/, '')} yr`;
}

function statBlock(x, labelY, valueY, label, value) {
  return [
    `<text x="${x}" y="${labelY}" font-family="${SANS}" font-size="10" letter-spacing="1.4" fill="${THEME.muted}">${esc(label.toUpperCase())}</text>`,
    `<text x="${x}" y="${valueY}" font-family="${SANS}" font-size="22" font-weight="600" fill="${THEME.title}">${esc(value)}</text>`,
  ].join('\n  ');
}

export function renderCard(stats) {
  const parts = [];
  let y = 52;

  // Header
  parts.push(
    `<text x="${PAD}" y="${y}" font-family="${SANS}" font-size="25" font-weight="700" fill="${THEME.title}">${esc(fit(stats.name, WIDTH - PAD * 2 - 190, 25))}</text>`,
  );
  const handle = `@${stats.login}`;
  parts.push(
    `<text x="${WIDTH - PAD}" y="${y - 2}" text-anchor="end" font-family="${MONO}" font-size="14" fill="${THEME.muted}">${esc(handle)}</text>`,
  );

  y += 22;
  const meta = [stats.location, stats.company].filter(Boolean).join('  \u00b7  ');
  parts.push(
    `<text x="${PAD}" y="${y}" font-family="${SANS}" font-size="13" fill="${THEME.muted}">${esc(fit(meta || stats.url.replace(/^https?:\/\//, ''), WIDTH - PAD * 2, 13))}</text>`,
  );

  // Bio
  y += 26;
  const bioLines = stats.bio ? wrap(stats.bio, WIDTH - PAD * 2, 14).slice(0, 3) : [];
  for (const line of bioLines) {
    parts.push(
      `<text x="${PAD}" y="${y}" font-family="${SANS}" font-size="14" fill="${THEME.muted}">${esc(line)}</text>`,
    );
    y += 20;
  }

  // Stats row
  y += 12;
  parts.push(`<line x1="${PAD}" y1="${y}" x2="${WIDTH - PAD}" y2="${y}" stroke="${THEME.border}" stroke-width="1"/>`);
  const labelY = y + 26;
  const valueY = y + 54;
  const columns = [
    ['Repositories', String(stats.publicRepos)],
    ['Stars earned', String(stats.stars)],
    ['Forks', String(stats.forks)],
    ['Followers', String(stats.followers)],
    ['Account age', formatAge(stats.accountAgeDays)],
  ];
  const columnWidth = (WIDTH - PAD * 2) / columns.length;
  columns.forEach(([label, value], i) => {
    parts.push(statBlock(PAD + i * columnWidth, labelY, valueY, label, value));
  });
  y = valueY + 22;

  // Languages
  if (stats.languages.length) {
    parts.push(`<line x1="${PAD}" y1="${y}" x2="${WIDTH - PAD}" y2="${y}" stroke="${THEME.border}" stroke-width="1"/>`);
    const barY = y + 18;
    const barWidth = WIDTH - PAD * 2;
    const radius = 5;
    parts.push(
      `<rect x="${PAD}" y="${barY}" width="${barWidth}" height="10" rx="${radius}" fill="${THEME.bar}"/>`,
    );
    const clipId = 'gh-card-langbar';
    parts.push(
      `<defs><clipPath id="${clipId}"><rect x="${PAD}" y="${barY}" width="${barWidth}" height="10" rx="${radius}"/></clipPath></defs>`,
    );
    let x = PAD;
    let remaining = barWidth;
    const segments = [];
    stats.languages.forEach((lang, i) => {
      const isLast = i === stats.languages.length - 1;
      const width = isLast ? remaining : Math.max(2, Math.round((lang.percent / 100) * barWidth));
      if (width <= 0) return;
      segments.push(`<rect x="${x}" y="${barY}" width="${width}" height="10" fill="${lang.color}"/>`);
      x += width;
      remaining -= width;
    });
    parts.push(`<g clip-path="url(#${clipId})">${segments.join('')}</g>`);

    // Legend
    let legendX = PAD;
    const legendY = barY + 28;
    stats.languages.forEach((lang) => {
      const text = `${lang.name} ${lang.percent.toFixed(1)}%`;
      const width = 10 + 6 + textWidth(text, 12);
      if (legendX + width > WIDTH - PAD) return;
      parts.push(`<circle cx="${legendX + 4}" cy="${legendY - 4}" r="4" fill="${lang.color}"/>`);
      parts.push(
        `<text x="${legendX + 14}" y="${legendY}" font-family="${SANS}" font-size="12" fill="${THEME.muted}">${esc(text)}</text>`,
      );
      legendX += width + 16;
    });
    y = legendY + 18;
  }

  // Top repositories
  if (stats.topRepos.length) {
    parts.push(`<line x1="${PAD}" y1="${y}" x2="${WIDTH - PAD}" y2="${y}" stroke="${THEME.border}" stroke-width="1"/>`);
    y += 24;
    parts.push(
      `<text x="${PAD}" y="${y}" font-family="${SANS}" font-size="10" letter-spacing="1.4" fill="${THEME.muted}">TOP REPOSITORIES</text>`,
    );
    y += 24;
    for (const repo of stats.topRepos) {
      const starText = `\u2605 ${repo.stars}`;
      const starWidth = textWidth(starText, 12) + 6;
      parts.push(
        `<text x="${WIDTH - PAD}" y="${y}" text-anchor="end" font-family="${SANS}" font-size="12" fill="${THEME.star}">${esc(starText)}</text>`,
      );
      parts.push(
        `<text x="${PAD}" y="${y}" font-family="${MONO}" font-size="13" fill="${THEME.accent}">${esc(fit(repo.name, 190, 13, true))}</text>`,
      );
      const descX = PAD + 206;
      const descWidth = WIDTH - PAD - starWidth - descX;
      const description = repo.description || repo.language || 'no description';
      parts.push(
        `<text x="${descX}" y="${y}" font-family="${SANS}" font-size="13" fill="${THEME.muted}">${esc(fit(description, descWidth, 13))}</text>`,
      );
      y += 28;
    }
  }

  // Footer
  y += 6;
  const stamp = new Date(stats.generatedAt).toISOString().slice(0, 10);
  parts.push(
    `<text x="${PAD}" y="${y}" font-family="${SANS}" font-size="11" fill="${THEME.muted}">gh-card \u00b7 github.com/${esc(stats.login)} \u00b7 ${stamp}</text>`,
  );
  const height = y + 28;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${height}" viewBox="0 0 ${WIDTH} ${height}" role="img" aria-label="GitHub profile card for ${esc(stats.login)}">
  <rect x="0.5" y="0.5" width="${WIDTH - 1}" height="${height - 1}" rx="14" fill="${THEME.bg}" stroke="${THEME.border}"/>
  ${parts.join('\n  ')}
</svg>
`;
}
