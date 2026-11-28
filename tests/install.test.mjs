import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const installer = fileURLToPath(new URL('../scripts/install.mjs', import.meta.url));
const readSource = file => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const mcp = 'mcp_config.json';
const template = JSON.parse(readSource(mcp));

function setup(t) {
  const dir = mkdtempSync(join(tmpdir(), 'agy config '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return {
    dir,
    read: file => readFileSync(join(dir, file), 'utf8'),
    write: (file, contents) => writeFileSync(join(dir, file), contents),
    run(expected = 0) {
      const result = spawnSync(process.execPath, [installer, dir], { encoding: 'utf8' });
      assert.equal(result.status, expected, result.error?.message ?? result.stderr);
      return result;
    },
  };
}

test('installs all files on a clean machine', t => {
  const { read, run } = setup(t);
  run();
  for (const file of ['AGENTS.md', 'agents/worker.md', 'agents/scout.md', 'agents/reviewer.md']) {
    assert.equal(read(file), readSource(file));
  }
  assert.deepEqual(JSON.parse(read(mcp)), template);
});

test('merges managed MCP entries, backs up changes, and is idempotent', t => {
  const { dir, read, run, write } = setup(t);
  const custom = { command: 'custom' };
  const previous = JSON.stringify({
    customSetting: true,
    mcpServers: { custom, ambient: { command: 'old-ambient' } },
  });
  write(mcp, previous);
  write('AGENTS.md', 'previous instructions');
  run();
  assert.deepEqual(JSON.parse(read(mcp)), {
    customSetting: true,
    mcpServers: { custom, ...template.mcpServers },
  });
  const before = readdirSync(dir);
  assert.equal(read(before.find(file => file.startsWith(`${mcp}.bak.`))), previous);
  assert.equal(read(before.find(file => file.startsWith('AGENTS.md.bak.'))), 'previous instructions');
  assert.match(run().stdout, /unchanged mcp_config\.json/);
  assert.deepEqual(readdirSync(dir), before);
});

test('installs into a T3 Code ACP profile with an empty MCP placeholder', t => {
  const root = mkdtempSync(join(tmpdir(), 't3 agy profile '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const config = join(root, 'config');
  const signInState = join(root, 'antigravity-acp', 'settings.json');
  mkdirSync(config);
  mkdirSync(join(root, 'antigravity-acp'));
  writeFileSync(signInState, '{"example":"keep"}');
  writeFileSync(join(config, mcp), '');
  const result = spawnSync(process.execPath, [installer, config], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(readFileSync(join(config, mcp), 'utf8')), template);
  for (const file of ['AGENTS.md', 'agents/worker.md', 'agents/scout.md', 'agents/reviewer.md']) {
    assert.equal(readFileSync(join(config, file), 'utf8'), readSource(file));
  }
  assert.equal(readFileSync(signInState, 'utf8'), '{"example":"keep"}');
  const backup = readdirSync(config).find(file => file.startsWith(`${mcp}.bak.`));
  assert.equal(readFileSync(join(config, backup), 'utf8'), '');
});

test('does not modify the installation when the live MCP config is invalid', t => {
  const { dir, read, run, write } = setup(t);
  for (const invalid of ['{', '{"mcpServers":[]}']) {
    write(mcp, invalid);
    assert.match(run(1).stderr, /install failed/);
    assert.equal(read(mcp), invalid);
    assert.ok(!existsSync(join(dir, 'AGENTS.md')));
    assert.deepEqual(readdirSync(dir), [mcp]);
  }
});

test('worker explicitly declares required implementation tools', () => {
  const frontmatter = readSource('agents/worker.md').split('---')[1];
  const lines = frontmatter.split(String.fromCharCode(10));
  const start = lines.indexOf('tools:');
  assert.notEqual(start, -1, 'worker must not fall back to read-only default tools');
  const tools = lines.slice(start + 1, lines.indexOf('subagent: true')).map(line => line.trim().slice(2));
  assert.deepEqual(tools, ['read_file', 'edit_file', 'write_file', 'run_command', 'manage_task']);
});
