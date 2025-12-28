#!/usr/bin/env node

import { syncAllVersions } from './core';

const targetVersion = process.argv[2];
const rootDir = process.cwd();

const run = (): void => {
  if (!targetVersion) {
    console.log('\x1b[31mError:\x1b[0m Please provide a version (e.g., vs 2.0.0)');
    process.exit(1);
  }

  console.log(`\x1b[36mVersync:\x1b[0m Updating to ${targetVersion}...\n`);

  const results = syncAllVersions({ targetVersion, rootDir });

  results.forEach(result => {
    if (result.updated) {
      console.log(`\x1b[32m  ✓\x1b[0m ${result.file}`);
    }
  });

  console.log('\n\x1b[32mDone.\x1b[0m');
};

run();
