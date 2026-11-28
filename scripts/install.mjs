import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync, constants } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const source = fileURLToPath(new URL('../', import.meta.url));
const target = resolve(process.argv[2]);

function readJson(path, { allowEmpty = false } = {}) {
  const text = readFileSync(path, 'utf8').replace(/^\uFEFF/, '');
  // Antigravity ACP can create an empty mcp_config.json on first launch.
  const data = allowEmpty && !text.trim() ? {} : JSON.parse(text);
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error(`Expected a JSON object in ${path}`);
  }
  if (Object.hasOwn(data, 'mcpServers') &&
      (!data.mcpServers || typeof data.mcpServers !== 'object' || Array.isArray(data.mcpServers))) {
    throw new Error(`Expected an mcpServers object in ${path}`);
  }
  return data;
}

function install(path, content) {
  const label = relative(target, path);
  if (existsSync(path)) {
    if (readFileSync(path).equals(content)) {
      console.log(`    unchanged ${label}`);
      return;
    }
    const backup = `${path}.bak.${Date.now()}`;
    copyFileSync(path, backup, constants.COPYFILE_EXCL);
    console.log(`    backed up ${label} -> ${backup}`);
  }
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
  console.log(`    installed ${label}`);
}

try {
  const mcpPath = resolve(target, 'mcp_config.json');
  const template = readJson(resolve(source, 'mcp_config.json'));
  const current = existsSync(mcpPath) ? readJson(mcpPath, { allowEmpty: true }) : {};
  // Replace managed entries as units, so stale fields from a different
  // transport don't survive. Keep every other server and top-level setting.
  const merged = { ...current, mcpServers: { ...current.mcpServers, ...template.mcpServers } };
  const files = ['AGENTS.md', 'agents/worker.md', 'agents/scout.md', 'agents/reviewer.md'].map(file =>
    [resolve(target, file), readFileSync(resolve(source, file))]
  );

  console.log(`==> Applying Antigravity CLI config to ${target}`);
  for (const [path, content] of files) install(path, content);
  if (JSON.stringify(merged) !== JSON.stringify(current)) {
    install(mcpPath, Buffer.from(JSON.stringify(merged, null, 2) + '\n'));
  } else {
    console.log('    unchanged mcp_config.json');
  }
} catch (error) {
  console.error(`Antigravity config install failed: ${error.message}`);
  process.exitCode = 1;
}
