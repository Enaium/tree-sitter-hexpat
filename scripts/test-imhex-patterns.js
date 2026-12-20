#!/usr/bin/env node
'use strict';

/**
 * Integration test: parse every PatternLanguage source file in
 * https://github.com/WerWolv/ImHex-Patterns and require zero ERROR/MISSING
 * nodes.
 *
 * Usage:
 *   node scripts/test-imhex-patterns.js [path/to/ImHex-Patterns]
 *
 * The repository is cloned shallowly into .cache/ImHex-Patterns when no path
 * is given and IMHEX_PATTERNS_DIR is not set.
 */

const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const REPO_URL = 'https://github.com/WerWolv/ImHex-Patterns.git';
const EXTENSIONS = new Set(['.hexpat', '.pat', '.hexinc', '.cs']);
const SOURCE_DIRS = ['patterns', 'includes'];

function resolvePatternsDir() {
  const arg = process.argv[2];
  const env = process.env.IMHEX_PATTERNS_DIR;
  const dir = arg
    ? path.resolve(arg)
    : env
      ? path.resolve(env)
      : path.join(ROOT, '.cache', 'ImHex-Patterns');

  if (!fs.existsSync(dir)) {
    console.log(`Cloning ImHex-Patterns into ${dir} ...`);
    fs.mkdirSync(path.dirname(dir), { recursive: true });
    const result = spawnSync('git', ['clone', '--depth', '1', REPO_URL, dir], {
      stdio: 'inherit',
    });
    if (result.status !== 0) {
      throw new Error(`Failed to clone ${REPO_URL}`);
    }
  }

  return dir;
}

function collectSources(dir) {
  const files = [];
  const stack = [dir];
  while (stack.length > 0) {
    const current = stack.pop();
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) {
        stack.push(full);
      } else if (entry.isFile() && EXTENSIONS.has(path.extname(entry.name))) {
        files.push(full);
      }
    }
  }
  return files;
}

function main() {
  const patternsDir = resolvePatternsDir();
  const files = [];
  for (const subdir of SOURCE_DIRS) {
    const absolute = path.join(patternsDir, subdir);
    if (fs.existsSync(absolute)) {
      files.push(...collectSources(absolute));
    }
  }
  files.sort();

  if (files.length === 0) {
    throw new Error(`No PatternLanguage sources found in ${patternsDir}`);
  }

  const counts = {};
  for (const file of files) {
    const ext = path.extname(file);
    counts[ext] = (counts[ext] || 0) + 1;
  }
  const breakdown = Object.entries(counts)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([ext, count]) => `${count} ${ext}`)
    .join(', ');

  const result = spawnSync(
    'tree-sitter',
    ['parse', '--json-summary', '--grammar-path', ROOT, ...files],
    {
      encoding: 'utf8',
      maxBuffer: 128 * 1024 * 1024,
    },
  );

  if (result.error) {
    throw new Error(
      `Could not run tree-sitter CLI: ${result.error.message}\n` +
        'Install it with `npm install` or `cargo install tree-sitter-cli`.',
    );
  }

  const stdout = result.stdout || '';
  const marker = '"parse_summaries"';
  const markerIndex = stdout.indexOf(marker);
  if (markerIndex === -1) {
    process.stderr.write(result.stderr || '');
    process.stderr.write(stdout);
    throw new Error('tree-sitter did not produce a JSON parse summary');
  }
  const jsonStart = stdout.lastIndexOf('{', markerIndex);
  const diagnostics = stdout.slice(0, jsonStart).trim();
  const summary = JSON.parse(stdout.slice(jsonStart));

  const failed = summary.parse_summaries.filter(entry => !entry.successful);
  if (failed.length > 0) {
    if (diagnostics) {
      console.error(diagnostics);
    }
    console.error(
      `\n${failed.length} of ${files.length} PatternLanguage files failed to parse:`,
    );
    for (const entry of failed) {
      console.error(`  ${path.relative(patternsDir, entry.file)}`);
    }
    process.exit(1);
  }

  const stats = summary.cumulative_stats;
  const totalMs =
    stats.total_duration.secs * 1000 + stats.total_duration.nanos / 1e6;
  console.log(
    `Parsed ${stats.successful_parses}/${files.length} PatternLanguage files ` +
      `from ImHex-Patterns (${breakdown}) in ${totalMs.toFixed(1)} ms — no errors.`,
  );
}

try {
  main();
} catch (error) {
  console.error(error.message || error);
  process.exit(1);
}
