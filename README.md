# EdgeOrigin for Codex

Connect your **EdgeOrigin** website to OpenAI Codex using OAuth 2.0 (PKCE S256) and EdgeOrigin's scoped remote MCP server (`https://edgeorigin.app/mcp/agents`). Review, edit, and publish posts and pages, manage media and SEO, administer themes, plugins, and settings, and switch between authorized websites with explicit browser approval.

[Setup guide](https://edgeorigin.app/docs/api-overview) · [Watch the demo](https://drive.google.com/file/d/1evfHIIbbMuGi3XxLsdBPBC-xkqa1gDqf/view?usp=drive_link) · [Manage access](https://edgeorigin.app/oauth/agents/connections)

## Windows Quick Start · 1.3.0

Extract `EdgeOrigin-1.3.0-Local-Codex.zip` (or the GitHub source archive) to a permanent folder. Keep its hidden `.agents` folder. *(Use `EdgeOrigin-1.3.0-Directory.zip` only for OpenAI Plugin Directory uploads.)* With Node.js 18+ and Codex CLI installed, open **EdgeOrigin.cmd** and type **INSTALL** on a new profile.

## Install from GitHub

```sh
codex plugin marketplace add Fastoraio/edgeorigin-codex-plugin
codex plugin add edgeorigin@edgeorigin-marketplace
```

Or from an extracted local folder containing `.agents/` and `plugins/`:

```sh
codex plugin marketplace add .
codex plugin add edgeorigin@edgeorigin-marketplace
```

## Sign In and Choose Access

Choose one website on **edgeorigin.app** and the permission tier you need:

| Access Tier | Login Command | Capabilities |
| --- | --- | --- |
| **Read only** | `codex mcp login edgeorigin --scopes read --oauth-client-registration dcr` | Site context, posts, pages, media, and job listings |
| **Read + Drafts** | `codex mcp login edgeorigin --scopes read,draft --oauth-client-registration dcr` | Read + create private blog post drafts |
| **Read + Edit & Publish** | `codex mcp login edgeorigin --scopes read,publish --oauth-client-registration dcr` | Read & Draft + edit/publish/schedule posts, create/edit pages, media uploads/metadata, and SEO audits/updates |
| **Full Site Control** | `codex mcp login edgeorigin --scopes read,full_site_control --oauth-client-registration dcr` | All supported EdgeOrigin MCP tools (posts, pages, media, categories, tags, jobs, themes, templates, styles, widgets, plugins, menus, forms, leads, comments, SEO, settings, and revisions) — site admins |

## Switch Websites or Change Permissions

1. Stop active edits and ask Codex: *"Which website is connected? Show the domain, access, and management link without making changes."*
2. Open the returned [Agent Connections](https://edgeorigin.app/oauth/agents/connections) link, verify the connection reference, app, and callback, choose another eligible website (at the same or lower tier), review, and click **Approve change**.
3. Open a fresh chat (or refresh access) and verify the new domain via `site_get_context` before editing.
4. To upgrade to a higher tier (for example, from `draft` to `publish` or `full_site_control`), run a fresh sign-in in Codex or use **EdgeOrigin.cmd**.
5. To disconnect completely, click **Revoke access** on [Agent Connections](https://edgeorigin.app/oauth/agents/connections).

## Maintainer Checks & Building ZIP Archives

```sh
node --test tools/connection.test.cjs
python3 -B tools/build_plugin.py --out-dir dist
```

`build_plugin.py` validates both manifests and generates two verified archives in `dist/`:
- **`EdgeOrigin-1.3.0-Directory.zip`** — 4-file Agent Plugins 1.0 package with OpenAI OAuth (`baseScopes: ["read"]`, `defaultScopes: ["read", "draft", "publish", "full_site_control"]`) for OpenAI Plugin Directory upload.
- **`EdgeOrigin-1.3.0-Local-Codex.zip`** — Complete local Codex marketplace package (`.agents/plugins/marketplace.json`, `plugins/edgeorigin/`, `EdgeOrigin.cmd`, and `tools/`) for local testing.

[Privacy](https://edgeorigin.app/privacy) · [Terms](https://edgeorigin.app/terms)
