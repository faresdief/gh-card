#!/usr/bin/env node
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { getUser, getViewer, listRepos } from '../src/api.js';
import { summarize } from '../src/stats.js';
import { renderCard } from '../src/card.js';
import { renderMarkdown, renderTerminal } from '../src/markdown.js';

const VERSION = '1.0.0';

const HELP = `gh-card ${VERSION}

Turn a GitHub profile into an SVG card and a Markdown block.

Usage
  gh-card --user <login> [options]

Options
  -u, --user <login>   GitHub username. Defaults to the token's own account.
  -o, --out <dir>      Where to write gh-card.svg and gh-card.md. Default: .
      --top <n>        How many repositories to list. Default: 4
      --no-svg         Skip the SVG file.
      --no-md          Skip the Markdown file.
      --json           Print the raw stats as JSON instead of the summary.
  -t, --token <token>  GitHub token. Default: $GITHUB_TOKEN or $GH_TOKEN.
  -h, --help           Show this help.
  -v, --version        Show the version.

Examples
  gh-card --user octocat
  GITHUB_TOKEN=... gh-card --user octocat --out docs --top 6
`;

function parseArgs(argv) {
  const options = {
    user: '',
    out: '.',
    top: 4,
    svg: true,
    md: true,
    json: false,
    token: process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '',
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = () => {
      const value = argv[i + 1];
      if (value === undefined || value.startsWith('-')) {
        throw new Error(`Missing value for ${arg}`);
      }
      i += 1;
      return value;
    };

    switch (arg) {
      case '-u':
      case '--user':
        options.user = next();
        break;
      case '-o':
      case '--out':
        options.out = next();
        break;
      case '--top': {
        const value = Number.parseInt(next(), 10);
        if (!Number.isFinite(value) || value < 1 || value > 20) {
          throw new Error('--top must be a number between 1 and 20');
        }
        options.top = value;
        break;
      }
      case '-t':
      case '--token':
        options.token = next();
        break;
      case '--no-svg':
        options.svg = false;
        break;
      case '--no-md':
        options.md = false;
        break;
      case '--json':
        options.json = true;
        break;
      case '-h':
      case '--help':
        options.help = true;
        break;
      case '-v':
      case '--version':
        options.version = true;
        break;
      default:
        throw new Error(`Unknown option: ${arg}`);
    }
  }

  return options;
}

async function main() {
  let options;
  try {
    options = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(`gh-card: ${error.message}\n`);
    console.error(HELP);
    process.exitCode = 2;
    return;
  }

  if (options.help) {
    process.stdout.write(HELP);
    return;
  }
  if (options.version) {
    process.stdout.write(`${VERSION}\n`);
    return;
  }

  const login = options.user || (await getViewer(options.token));
  const user = await getUser(login, options.token);
  const repos = await listRepos(login, options.token);
  const stats = summarize(user, repos, { top: options.top });

  const written = [];
  if (options.svg || options.md) {
    const outDir = resolve(options.out);
    await mkdir(outDir, { recursive: true });
    if (options.svg) {
      const file = join(outDir, 'gh-card.svg');
      await writeFile(file, renderCard(stats), 'utf8');
      written.push(file);
    }
    if (options.md) {
      const file = join(outDir, 'gh-card.md');
      await writeFile(file, renderMarkdown(stats), 'utf8');
      written.push(file);
    }
  }

  if (options.json) {
    process.stdout.write(`${JSON.stringify(stats, null, 2)}\n`);
    return;
  }

  process.stdout.write(renderTerminal(stats));
  for (const file of written) {
    process.stdout.write(`wrote ${file}\n`);
  }
}

main().catch((error) => {
  console.error(`gh-card: ${error.message}`);
  process.exitCode = 1;
});
