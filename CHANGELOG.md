# EdgeOrigin for Codex

## 1.3.1

- Updated the `manage-edgeorigin` skill to prefer the short-lived, single-use signed binary upload flow (`media_start_upload` → HTTP `PUT` → `media_complete_upload`) for local JPEG, PNG, WebP, GIF, and PDF uploads and in-place replacements (`replaceMediaId`), avoiding inline `contentBase64` byte-skip corruption.

## 1.3.0

- Unlocked full EdgeOrigin MCP capabilities across all four OAuth scope tiers (`read`, `draft`, `publish`, `full_site_control`), including editing/publishing posts and pages, media management, SEO updates, and full site administration (themes, plugins, menus, widgets, settings, and revisions) for authorized admins.
- Enabled browser-approved website switching in Agent Connections across all permission tiers while enforcing target site membership, `fullSiteControlEnabled` policy, atomic token invalidation, and `connectionRef` verification.
- Fixed `.codex-plugin/plugin.json` to reference `"./.mcp.json"` per the official Codex plugin manifest schema.
- Updated `tools/connection.cjs`, `tools/status.cjs`, and `tools/build_plugin.py` to support all four permission tiers and build both `EdgeOrigin-1.3.0-Directory.zip` (OpenAI Directory upload) and `EdgeOrigin-1.3.0-Local-Codex.zip` (local Codex testing).
- Updated billing description to accurately match EdgeOrigin's live plans and fixed UTF-8 formatting in documentation.

## 1.2.0

- Verify the connected domain through the real context tool. The Windows helper adds option 5 and a read-only status command.
- Match a connection in the signed-in browser, approve a website change, then verify the new site and permissions after refresh.
- Build the single-plugin directory archive from the same source while keeping explicit OpenAI OAuth settings out of the local CLI transport.

## 1.1.0

- Open `EdgeOrigin.cmd` on Windows to connect, switch the local site, change permissions, log out, or open server grants.

## 1.0.0

- Initial single-site OAuth plugin.
