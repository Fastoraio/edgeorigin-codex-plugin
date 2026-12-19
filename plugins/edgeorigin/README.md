# EdgeOrigin for AI Clients (Codex, Claude Code, Cursor & MCP)

Connect your authorized **EdgeOrigin** website to Codex and other MCP clients using OAuth 2.0 (PKCE S256) and EdgeOrigin's scoped remote MCP connector (`https://edgeorigin.app/mcp/agents`). Each connection authorizes one website at a time — never share passwords, cookies, or static API tokens in chat.

## Access Levels

When signing in on `edgeorigin.app`, choose your website and the minimum permission tier needed for your task:

| Access Tier | OAuth Scope | Capabilities |
| --- | --- | --- |
| **Read** (default) | `read` | Inspect site context, posts, pages, media, and job listings (including unpublished drafts) |
| **Draft** | `read,draft` | Read + create private blog post drafts (`post_create_draft`) |
| **Edit & Publish Content** | `read,publish` | Read & Draft + edit/publish/schedule posts, create/edit pages, manage media metadata/uploads, and update SEO metadata |
| **Full Site Control** | `read,full_site_control` | All supported EdgeOrigin MCP tools for the connected site (posts, pages, media, categories, tags, jobs, themes, templates, styles, widgets, plugins, menus, forms, leads, comments, SEO, settings, and revisions) — requires site admin with full site control enabled |

## Install Locally in Codex (CLI / Desktop)

From the unpacked local marketplace directory containing `.agents/plugins/marketplace.json` and `plugins/edgeorigin/`:

```sh
codex plugin marketplace add .
codex plugin add edgeorigin@edgeorigin-marketplace
codex plugin list --marketplace edgeorigin-marketplace
```

Or install directly from the public GitHub repository:

```sh
codex plugin marketplace add Fastoraio/edgeorigin-codex-plugin
codex plugin add edgeorigin@edgeorigin-marketplace
```

Then sign in with the scope you need:

```sh
# Read only
codex mcp login edgeorigin --scopes read --oauth-client-registration dcr

# Read + Private drafts
codex mcp login edgeorigin --scopes read,draft --oauth-client-registration dcr

# Read + Edit & publish posts, pages, media & SEO
codex mcp login edgeorigin --scopes read,publish --oauth-client-registration dcr

# Full site control (site admins)
codex mcp login edgeorigin --scopes read,full_site_control --oauth-client-registration dcr
```

## Switch Websites or Revoke Access

1. Ask Codex: *"Which website is connected? Show the domain, access, and management link without making changes."*
2. Open the returned [Agent Connections](https://edgeorigin.app/oauth/agents/connections) link in your browser, confirm the connection reference, app, and callback, choose another eligible website (at the same or lower scope), review, and click **Approve change**.
3. Start a new chat (or refresh access) and re-check `site_get_context` before making any edits.
4. To upgrade to a higher permission tier (for example, from `draft` to `publish` or `full_site_control`), run a fresh sign-in in Codex.
5. To disconnect completely, click **Revoke access** on [Agent Connections](https://edgeorigin.app/oauth/agents/connections).

## Other MCP Clients

Use Streamable HTTP with `https://edgeorigin.app/mcp/agents` (supports OAuth 2.0 discovery, RFC 7591 Dynamic Client Registration, and PKCE S256):

- **Claude Code:** `claude mcp add --transport http edgeorigin https://edgeorigin.app/mcp/agents`
- **Cursor:** Merge the `edgeorigin` entry from `.mcp.json` into your MCP settings.

The [public Codex repository](https://github.com/Fastoraio/edgeorigin-codex-plugin) includes `EdgeOrigin.cmd`, the `tools/connection.cjs` helper, and `tools/build_plugin.py` to build both the **OpenAI Directory ZIP** (`EdgeOrigin-1.3.0-Directory.zip`) and the **Local Codex ZIP** (`EdgeOrigin-1.3.0-Local-Codex.zip`).
