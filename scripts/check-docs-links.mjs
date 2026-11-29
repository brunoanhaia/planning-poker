// Verifies that every internal link the Starlight build emits resolves to a
// file in the artifact. The docs pages link to each other with relative `.md`
// paths, so a wrong rewrite shows up here instead of on the published site.
import { readFile, readdir } from 'node:fs/promises';
import { extname, join } from 'node:path';

const DIST = 'apps/docs/dist';
const CONFIG = 'apps/docs/astro.config.mjs';

const config = await readFile(CONFIG, 'utf8');
const base = /const base = '([^']+)'/.exec(config)?.[1];
if (!base) {
    throw new Error(`Could not read the site base from ${CONFIG}`);
}

const pages = [];
async function walk(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
        const path = join(directory, entry.name);
        if (entry.isDirectory()) await walk(path);
        else if (extname(entry.name) === '.html') pages.push(path);
    }
}
await walk(DIST);

const broken = [];
for (const page of pages) {
    const html = await readFile(page, 'utf8');
    for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
        const url = match[1];
        if (!url.startsWith(`${base}/`)) continue;
        const path = url
            .split('#')[0]
            .split('?')[0]
            .slice(base.length + 1);
        const target =
            path === '' || path.endsWith('/') ? join(DIST, path, 'index.html') : join(DIST, path);
        let found = true;
        try {
            await readFile(target);
        } catch {
            found = false;
        }
        if (!found) broken.push(`${page}: ${url}`);
    }
}

if (broken.length > 0) {
    console.error(`Broken internal links in ${DIST}:`);
    for (const link of broken) console.error(`  ${link}`);
    process.exit(1);
}
console.log(`${pages.length} pages: every internal link resolves.`);
