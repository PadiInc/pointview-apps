// The pages Connection Profiles' Website fields point to (profiles/<name>/):
// each has its page for people and the same rules for software, and both
// describe the same properties.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';

const root = new URL('../profiles/', import.meta.url);
for (const name of await readdir(root)) {
  test(`${name}: the page links its Markdown at the very top, and both have the same properties`, async () => {
    const html = await readFile(new URL(`${name}/index.html`, root), 'utf8');
    const md = await readFile(new URL(`${name}/${name}.md`, root), 'utf8');
    assert.ok(html.indexOf(`href="${name}.md"`, html.indexOf('<body>')) < html.indexOf('<h1>'));
    assert.match(md, new RegExp(`^# ${name.replaceAll('.', '\\.')}:`));
    const inHtml = [...html.slice(html.indexOf('Every property')).matchAll(/<tr><td><code>([a-z_]+)<\/code>(?:<br><small>.*?<\/small>)?<\/td><td>(.*?)\.<\/td>/g)].map((m) => [m[1], m[2]]);
    const inMd = [...md.matchAll(/^\| `([a-z_]+)` \| (?:yes|no) \| [^|]+ \| ([^|]+) \| /gm)].map((m) => [m[1], m[2]]);
    assert.ok(inMd.length > 0);
    assert.deepEqual(inHtml, inMd);
  });
}
