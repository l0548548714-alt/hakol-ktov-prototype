#!/usr/bin/env node
/* ============================================================
   Copies the static studio app into the live site's Hosting
   folder ("files (3)/studio"), so it is served from
   https://akol-catuv.web.app/studio/ — the domain Firebase
   Authentication authorises for Google sign-in.

   The copy is static: every API call goes to the studio
   backend on Render (see the API_BASE rewrite below).
   ============================================================ */
import { cp, rm, mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const appRoot = path.resolve(here, '..');
const siteRoot = path.resolve(appRoot, '..', 'files (3)');
const outRoot = path.join(siteRoot, 'studio');

if (!existsSync(path.join(siteRoot, 'firebase.json'))) {
  console.error('לא נמצאה תיקיית האתר החי (files (3) עם firebase.json).');
  process.exit(1);
}

await rm(outRoot, { recursive: true, force: true });
await mkdir(outRoot, { recursive: true });

for (const entry of ['index.html', 'css', 'js']) {
  await cp(path.join(appRoot, entry), path.join(outRoot, entry), { recursive: true });
}

/* The Hosting copy has no Node server behind it — point it at Render. */
const configPath = path.join(outRoot, 'js', 'config.js');
const source = await readFile(configPath, 'utf8');
const patched = source.replace(
  "return STATIC_HOSTS.includes(location.hostname) ? STUDIO_API : '';",
  'return STUDIO_API;'
);
if (patched === source) {
  console.error('לא נמצאה שורת ה-API_BASE ב-js/config.js — עדכנו את הסקריפט.');
  process.exit(1);
}
await writeFile(configPath, patched, 'utf8');

console.log(`הועתק אל ${outRoot}`);
console.log('עכשיו: cd "files (3)" && firebase deploy --only hosting');
