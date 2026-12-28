import { readdir, readFile, access } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { Script } from 'node:vm';
async function files(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  return (
    await Promise.all(
      entries.map(entry =>
        entry.isDirectory()
          ? files(path.join(directory, entry.name))
          : path.join(directory, entry.name)
      )
    )
  ).flat();
}
for (const file of [...(await files('assets/js')), 'sw.js']) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) throw new Error(result.stderr);
  const source = await readFile(file, 'utf8');
  for (const match of source.matchAll(/from ['"]([^'"]+)['"]/g))
    await access(path.resolve(path.dirname(file), match[1]));
}
const worker = await readFile('sw.js', 'utf8');
for (const match of worker.matchAll(/^  '([^']+)',?$/gm)) await access(match[1]);
console.log('JavaScript syntax, module imports, and offline asset paths are valid.');

for (const file of ['404.html', 'offline.html']) {
  const html = await readFile(file, 'utf8');
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match => match[1]);
  for (const script of scripts) new Script(script, { filename: file });
  const game = file === '404.html' ? 'function mountFling' : 'function mountGame';
  if (!scripts.some(script => script.includes(game)))
    throw new Error(file + ': game was not bundled');
}
