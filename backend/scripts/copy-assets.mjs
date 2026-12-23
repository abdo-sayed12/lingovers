/**
 * Copies runtime assets next to the compiled output, so the deployed function
 * finds the certificate fonts and artwork without relying on bundler tracing.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const from = path.resolve(here, '../assets');
const to = path.resolve(here, '../dist/assets');

if (!fs.existsSync(from)) {
  console.log('no assets to copy');
  process.exit(0);
}

fs.rmSync(to, { recursive: true, force: true });
fs.cpSync(from, to, { recursive: true });
console.log('assets copied to dist/assets');
