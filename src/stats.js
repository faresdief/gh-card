// Turns raw GitHub API objects into the numbers the card shows.

// Colours GitHub uses for its language bar.
const LANGUAGE_COLORS = {
  JavaScript: '#f1e05a',
  TypeScript: '#3178c6',
  HTML: '#e34c26',
  CSS: '#563d7c',
  SCSS: '#c6538c',
  Python: '#3572A5',
  Java: '#b07219',
  'C#': '#178600',
  'C++': '#f34b7d',
  C: '#555555',
  Go: '#00ADD8',
  Rust: '#dea584',
  Ruby: '#701516',
  PHP: '#4F5D95',
  Shell: '#89e051',
  Swift: '#F05138',
  Kotlin: '#A97BFF',
  Dart: '#00B4AB',
  Lua: '#000080',
  Vue: '#41b883',
  Svelte: '#ff3e00',
  Astro: '#ff5a03',
  'Jupyter Notebook': '#DA5B0B',
  Dockerfile: '#384d54',
  Makefile: '#427819',
  PowerShell: '#012456',
  'C': '#555555',
};

const FALLBACK_COLORS = ['#8b949e', '#58a6ff', '#3fb950', '#d29922', '#bc8cff', '#f778ba'];

export function languageColor(name, index = 0) {
  return LANGUAGE_COLORS[name] || FALLBACK_COLORS[index % FALLBACK_COLORS.length];
}

function languageBreakdown(repos) {
  const bytes = new Map();
  for (const repo of repos) {
    if (!repo.language) continue;
    bytes.set(repo.language, (bytes.get(repo.language) || 0) + Math.max(1, repo.size || 1));
  }
  const total = [...bytes.values()].reduce((a, b) => a + b, 0);
  if (!total) return [];

  const all = [...bytes.entries()]
    .map(([name, size]) => ({ name, size, percent: (size / total) * 100 }))
    .sort((a, b) => b.size - a.size);

  const kept = all.slice(0, 5);
  const rest = all.slice(5);
  if (rest.length) {
    const size = rest.reduce((n, l) => n + l.size, 0);
    kept.push({ name: 'Other', size, percent: (size / total) * 100 });
  }
  return kept.map((l, i) => ({ ...l, color: languageColor(l.name, i) }));
}

function daysSince(iso) {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return 0;
  return Math.max(1, Math.round((Date.now() - then) / 86_400_000));
}

export function summarize(user, repos, { top = 4 } = {}) {
  const own = repos.filter((r) => !r.fork);
  const stars = own.reduce((n, r) => n + (r.stargazers_count || 0), 0);
  const forks = own.reduce((n, r) => n + (r.forks_count || 0), 0);
  const languages = languageBreakdown(own);

  const topRepos = [...own]
    .sort(
      (a, b) =>
        (b.stargazers_count || 0) - (a.stargazers_count || 0) ||
        (b.forks_count || 0) - (a.forks_count || 0) ||
        a.name.localeCompare(b.name),
    )
    .slice(0, top)
    .map((r) => ({
      name: r.name,
      url: r.html_url,
      description: r.description || '',
      stars: r.stargazers_count || 0,
      forks: r.forks_count || 0,
      language: r.language || '',
      pushedAt: r.pushed_at,
    }));

  const lastPush = own
    .map((r) => r.pushed_at)
    .filter(Boolean)
    .sort()
    .pop();

  return {
    login: user.login,
    name: user.name || user.login,
    bio: user.bio || '',
    url: user.html_url,
    avatar: user.avatar_url,
    company: user.company || '',
    location: user.location || '',
    blog: user.blog || '',
    createdAt: user.created_at,
    accountAgeDays: daysSince(user.created_at),
    publicRepos: own.length,
    stars,
    forks,
    followers: user.followers || 0,
    following: user.following || 0,
    languages,
    topRepos,
    lastPush: lastPush || null,
    generatedAt: new Date().toISOString(),
  };
}
