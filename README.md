# gh-card

A small command-line tool that turns any GitHub profile into a shareable card: an SVG you can drop into a README or a portfolio page, and a Markdown block with the same numbers.

It reads public data from the GitHub REST API and does the counting locally.

![Example card](./gh-card.svg)

## What it shows

- Repositories, stars, forks and followers
- A language breakdown, weighted by repository size
- Account age
- The most-starred repositories, with their descriptions

## Requirements

Node.js 18 or newer. No dependencies, no build step.

## Usage

```bash
git clone https://github.com/faresdief/gh-card.git
cd gh-card
node bin/gh-card.js --user faresdief
```

That writes `gh-card.svg` and `gh-card.md` into the current directory and prints a summary:

```
Fares mahmoud (@faresdief)
  AI-assisted developer. I build and ship complete web apps and games with AI tools.
  34 repos · 1 star · 0 forks · 1 follower
  languages: HTML 60%, JavaScript 39%, CSS 1%
  ★   1  Fares-mahmoud-profile — Digital business card for Fares Mahmoud, AI-assisted developer
  ★   0  Abou-El-Refaie — Arabic/English restaurant menu demo with a WhatsApp order draft
```

## Options

| Option | What it does |
| --- | --- |
| `-u, --user <login>` | GitHub username. Defaults to the account that owns the token. |
| `-o, --out <dir>` | Where to write the files. Default: the current directory. |
| `--top <n>` | How many repositories to list (1–20). Default: 4. |
| `--no-svg` | Skip the SVG. |
| `--no-md` | Skip the Markdown. |
| `--json` | Print the raw stats as JSON. |
| `-t, --token <token>` | GitHub token. Defaults to `$GITHUB_TOKEN` or `$GH_TOKEN`. |

## Rate limits

Unauthenticated requests get 60 calls an hour per IP, which is enough for a few runs. Set a token to get 5,000:

```bash
GITHUB_TOKEN=ghp_xxx node bin/gh-card.js --user faresdief
```

The token only needs public read access. Nothing is written back to GitHub.

## Running it on a schedule

`.github/workflows/update-card.yml` regenerates the card every day at 04:17 UTC and commits the result. Enable Actions on the repository and it works as is, using the built-in `GITHUB_TOKEN`.

You can also run it by hand from the Actions tab (`workflow_dispatch`).

## How it works

1. `GET /users/{login}` for the profile.
2. `GET /users/{login}/repos?per_page=100&page=N` until the pages run out, for the repositories.
3. Stars, forks, languages and the top repositories are aggregated in `src/stats.js`.
4. `src/card.js` draws the SVG, `src/markdown.js` writes the Markdown and the terminal summary.

No GitHub data is stored anywhere except in the two generated files.

## License

MIT. See [LICENSE](./LICENSE).
