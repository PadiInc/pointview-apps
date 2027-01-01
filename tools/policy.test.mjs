// Each app page's own rule names this site's address wherever it says 'self'. Pointview opens an app in a frame
// with no origin of its own, and Safari can then take 'self' to match nothing: the page comes without its styles
// and code (the Light and the Switch in Anto's Safari, 1 Jan 2027).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';

const SITE = 'https://padiinc.github.io';
const ROOT = new URL('../apps/', import.meta.url);

test("an app page's rule names this site beside 'self'", async () => {
  let pages = 0;
  for (const file of (await readdir(ROOT, { recursive: true })).filter((f) => f.endsWith('.html'))) {
    const policy = /<meta http-equiv="Content-Security-Policy" content="([^"]*)">/.exec(await readFile(new URL(file, ROOT), 'utf8'))?.[1];
    if (!policy) continue;
    pages++;
    for (const part of policy.split(';')) if (part.includes("'self'")) assert.ok(part.includes(`'self' ${SITE}`), `${file}: ${part.trim()}`);
  }
  assert.ok(pages >= 6, `${pages} pages looked at`);
});
