// Minimal GitHub REST API client used by gh-card.
// Docs: https://docs.github.com/en/rest

const API_BASE = 'https://api.github.com';

function buildHeaders(token) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'gh-card',
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function request(path, token) {
  const res = await fetch(API_BASE + path, { headers: buildHeaders(token) });

  if (!res.ok) {
    let message = '';
    try {
      const body = await res.json();
      if (body && body.message) message = `: ${body.message}`;
    } catch {
      // body was not JSON, the status line is enough
    }
    let hint = '';
    if (res.status === 404) hint = ' Check the username or repository name.';
    if (res.status === 403 || res.status === 429) {
      hint = ' Rate limit reached. Set GITHUB_TOKEN to raise it to 5,000 requests an hour.';
    }
    throw new Error(`GitHub API ${res.status} ${res.statusText} for ${path}${message}.${hint}`);
  }

  return res;
}

/** Public profile for a login. */
export async function getUser(login, token) {
  const res = await request(`/users/${encodeURIComponent(login)}`, token);
  return res.json();
}

/** The login behind the token, used when no --user is given. */
export async function getViewer(token) {
  if (!token) {
    throw new Error('No username given and no token available. Pass --user <login> or set GITHUB_TOKEN.');
  }
  const res = await request('/user', token);
  const user = await res.json();
  return user.login;
}

/** All public repositories owned by a login, newest activity first. */
export async function listRepos(login, token, max = 300) {
  const repos = [];
  for (let page = 1; repos.length < max; page += 1) {
    const path = `/users/${encodeURIComponent(login)}/repos?per_page=100&page=${page}&sort=updated&type=owner`;
    const res = await request(path, token);
    const batch = await res.json();
    if (!Array.isArray(batch) || batch.length === 0) break;
    repos.push(...batch);
    if (batch.length < 100) break;
  }
  return repos.slice(0, max);
}
