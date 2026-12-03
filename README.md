# agy-config

Portable user configuration for [Google Antigravity CLI](https://antigravity.google/docs/getting-started?tab=cli), matching the global instructions and MCP servers in the Codex and Claude Code configs.

| Source | Installed under `~/.gemini/config/` |
| --- | --- |
| `AGENTS.md` | `AGENTS.md` — auto-loaded Ambient memory and primary-only orchestration |
| `agents/worker.md` | `agents/worker.md` — implementation and validation |
| `agents/scout.md` | `agents/scout.md` — read-only research (prompt restriction) |
| `agents/reviewer.md` | `agents/reviewer.md` — independent reviewer with file/search tools and a sandboxed shell, instructed not to edit |
| `mcp_config.json` | `mcp_config.json` — merges paper, ambient, mobbin, and browse |

## Install

With Node.js 18+ on PATH, run `bash ./install.sh` (Git Bash, macOS, Linux) or
`./install.ps1` (PowerShell). The installer doesn't need `agy` or contact any
MCP server. Set `AGY_CONFIG_DIR` to install to a different destination for testing
(or use `-ConfigDir` in PowerShell). Antigravity still discovers its config in the
standard location.

The installer copies the instruction and role files, replaces the four managed
MCP entries, and preserves other servers and top-level settings. Changed files
are backed up as `*.bak.<timestamp>`; identical installs don't create backups.
An empty MCP file is accepted as an Antigravity placeholder. Otherwise, invalid
JSON stops installation before anything is copied. Re-run the installer after editing this repo.

## ACP and T3 Code

Plain `agy acp` uses the same config as the CLI unless the client passes
`--gemini-dir <profile>`, in which case it reads `<profile>/config/`.
[T3 Code](https://github.com/pingdotgg/t3code/blob/main/docs/user/providers-antigravity.md)
uses an isolated profile per provider instance. Its rule sync does not copy this repo's
terminal `config/AGENTS.md`, roles, or MCP settings into that profile.

After enabling and signing into Antigravity in T3 Code, find your instance's profile
directory under `~/.t3/userdata/providers/antigravity/` on the machine running the
provider. Use the specific profile directory (not its `antigravity-acp` subdirectory).
On a default installation with one Antigravity instance, it is the only directory there.
Replace `<profile-id>` below and verify that the profile's `config` directory already
exists before running the installer; a mistyped path won't be read by T3 Code.

```bash
AGY_CONFIG_DIR="$HOME/.t3/userdata/providers/antigravity/<profile-id>/config" bash ./install.sh
```

```powershell
./install.ps1 -ConfigDir "$HOME/.t3/userdata/providers/antigravity/<profile-id>/config"
```

This updates the rules, roles, and MCP config (with backups as needed), not the
profile's authentication or session history. T3 Code's root-level `AGENTS.md` and
`GEMINI.md` sync is separate, and those files can add instructions alongside this
config. Re-run for any other instance you want to configure. Start a new Antigravity
thread in T3 Code to pick up the changes. Give the MCP servers a few seconds to
connect before checking which tools are available.
MCP executables must be on the provider process's PATH, which can differ from an
interactive shell's PATH, especially when T3 Code starts from the desktop.

## Verify

Start or restart `agy` and open `/mcp` to inspect connections or reload MCP config.
The [global rules](https://antigravity.google/docs/rules?tab=cli) and
[reviewer](https://antigravity.google/docs/subagents?tab=cli) are discovered from disk.
Other global and workspace rules can also be loaded alongside these.

- **paper**: Requires Paper Desktop and `paper` on PATH (typically `~/.paper/bin`).
- **ambient**: Requires Ambient Desktop (Rune) running and `ambient` on PATH (`ambient mcp` over stdio).
- **mobbin**: Uses `npx -y mcp-remote https://api.mobbin.com/mcp`. On Windows, use
  a spawnable `npx` executable (for example, a mise shim), not just `npx.cmd`.
  The first connection may open a browser for OAuth; the cache in `~/.mcp-auth`
  is shared with clients using the same command.
- **browse**: Requires `browse` on PATH (typically `~/.local/bin`) and the browse
  extension in your Chrome-family browser.

Run `node --test tests/install.test.mjs` to test the installer without touching your live config.

## Delegation

The primary agent coordinates worker implementation, scout read-only research,
and reviewer checks before completion. These are prompt-only responsibilities;
the primary-only orchestration section does not apply to delegated agents.
Worker explicitly declares read, edit, write, command, and task-management tools;
omitting tools would grant only read-only defaults. Scout uses the existing reviewer's file/search/
sandboxed-shell tool list, but its no-write rule is a prompt restriction, not
capability enforcement. Reviewer can run checks but remains instructed not to edit.

For a prompt-only update to an existing installation, back up changed files and
copy only `AGENTS.md`, `agents/worker.md`, `agents/scout.md`, and
`agents/reviewer.md` into its documented config directory. Do not run the full
installer for this mode: it also updates managed MCP entries. Preserve live
`config.json`, `mcp_config.json`, authentication, and machine-specific files.
Verify the intended config directory is already in use before copying.
