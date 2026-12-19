# EdgeOrigin for Codex

Connect one EdgeOrigin website to Codex. Review posts, inspect pages and media, or create a private draft with permission. This free plugin includes the `manage-edgeorigin` skill and a remote MCP connector.

[Setup guide](https://edgeorigin.app/docs/api-overview) · [Watch the demo](https://drive.google.com/file/d/1evfHIIbbMuGi3XxLsdBPBC-xkqa1gDqf/view?usp=drive_link) · [Manage access](https://edgeorigin.app/oauth/agents/connections)

## Windows quick start · 1.2.0

Extract the GitHub source archive to a permanent folder. Keep its hidden .agents folder. The directory submission ZIP is for the publisher only. With Node.js 18+ and Codex CLI installed, open **EdgeOrigin.cmd**. On a new profile type **INSTALL** when prompted. For an existing connection the menu uses that profile directly. It does not overwrite another marketplace or upgrade a hosted directory installation.

## Install from GitHub

Use a recent [Codex CLI](https://developers.openai.com/codex/cli/) with plugin support and Git. You need an EdgeOrigin account with access to a website. This repository is a publisher-managed marketplace. You can install directly without finding a public directory listing.

Run these commands in Command Prompt, PowerShell or a terminal.

```sh
codex plugin marketplace add Fastoraio/edgeorigin-codex-plugin
codex plugin add edgeorigin@edgeorigin-marketplace
```

If GitHub shorthand fails, replace the first command with `codex plugin marketplace add https://github.com/Fastoraio/edgeorigin-codex-plugin.git`. For an offline copy of the package, extract the GitHub ZIP, open its root folder containing `.agents` and `plugins`, and run `codex plugin marketplace add .` followed by the second command. Keep that folder in place. Connecting to EdgeOrigin requires internet access.

## Sign in and choose one site

If Codex opens your browser during installation, check the account, website and permission. Only approve requests you initiated with a callback you recognize. A local CLI can use a loopback address. If you still need to sign in, start with read access.

```sh
codex mcp login edgeorigin --scopes read --oauth-client-registration dcr
```

For private drafts, use this login command instead and choose **Read and create post drafts**.

```sh
codex mcp login edgeorigin --scopes read,draft --oauth-client-registration dcr
```

Select your website on **edgeorigin.app** even if it uses a custom domain. Available options depend on your role and site policy. Read access can include unpublished content. Use Read or Draft for this plugin. Cancel any request for publishing or full control. Never share passwords, tokens or callback URLs in chat.

## Check your installation

```sh
codex plugin list --marketplace edgeorigin-marketplace
codex mcp list
codex
```

Look for `installed, enabled` and the server `edgeorigin` at `https://edgeorigin.app/mcp/agents`. In the new Codex session, ask

> Use the connected EdgeOrigin MCP server to show my website name, domain and three latest posts with their statuses. Do not change anything.

Check the domain before requesting a write. With Draft access, the next prompt creates one real post.

> Check whether the slug welcome-note is available. If it is, create a private draft titled Welcome Note with a short introduction. Retrieve it and confirm its ID and status. Do not publish.

## Check or switch websites

First stop any ongoing edits. From a chat with EdgeOrigin available, ask “Which website is connected? Show the domain, access and management link. Make no changes.” A successful `site_get_context` response identifies the site. A green check can appear while the tool is unavailable.

### In a browser

1. Open the returned link, sign in on EdgeOrigin and match the connection reference, app and callback. Leave any unrelated or reviewer connection alone.
2. With the 1.2 connector active, select one of your other eligible sites or reduce access. Choose **Review change**. Check the domain and permission before **Approve change**. All chats sharing this connection will use the new site after refresh. The old access token stops working immediately.
3. Start a new chat with EdgeOrigin and verify the domain and reference before asking for new work. If your app cannot refresh, sign in through that app again. Increased access needs fresh authorization.
4. To end access, use **Revoke access** on the matching record in [Agent Connections](https://edgeorigin.app/oauth/agents/connections). This disconnects every chat sharing that grant. Other authorizations stay intact.

If your chat cannot call the server, supplying a website address will not authorize it. Check that EdgeOrigin is enabled for that chat and sign in if offered. Do not replace an in-review submission or remove the plugin to change sites.

### With a local CLI profile

Open **EdgeOrigin.cmd** on Windows, or run `node tools/connection.cjs` from this checkout. Use a recent Codex CLI and Node.js 18 or later.

| Menu | Action |
| --- | --- |
| 1 | Sign in with read access and choose a website. |
| 2 | Sign in with read and private draft access. |
| 3 | Sign out of this local profile after confirmation. Server access can remain active. |
| 4 | Open Agent Connections on Windows or print its address. |
| 5 | Read the connected domain and permissions without starting a model turn. |

You can also run `node tools/connection.cjs --status`. The helper checks the registered endpoint first. It uses the local Codex app-server to call the context tool. If an earlier connector returns just a domain, check permissions on EdgeOrigin. A hosted plugin can use a separate connection from the CLI.

## Troubleshooting

- **Already using MCP?** Check `codex mcp list` first. Avoid duplicate registrations. If a server named `edgeorigin` already points to another endpoint, keep it intact and use a separate profile. The existing `/mcp` connection is independent.
- **Unknown command or flag?** Update Codex CLI and check `codex plugin --help` and `codex mcp login --help`.
- **Wrong website or account?** Stop active tasks, sign in to the correct EdgeOrigin account in your browser and repeat login. Check site membership if your domain is missing.
- **Need help?** [Contact EdgeOrigin](https://edgeorigin.app/contact) with the Codex version and a redacted error message.

## Maintainer checks

Run `node --test tools/connection.test.cjs` and `python3 -B tools/check_cli.py` in the repository root. The second check installs into a temporary profile and verifies MCP discovery without signing in.

To build the publisher upload, run `python3 -B tools/build_plugin.py --out-dir dist`. The four-file directory ZIP adds OpenAI's OAuth settings. The local marketplace uses a transport-only MCP declaration and OAuth discovery. Keep those formats separate. Uploading to the directory and updating a private plugin are separate actions.

## Uninstall only

Revoke the grant in [EdgeOrigin Connections](https://edgeorigin.app/oauth/agents/connections) before removing the plugin. This does not undo previous edits.

```sh
codex mcp logout edgeorigin
codex plugin remove edgeorigin@edgeorigin-marketplace
codex plugin marketplace remove edgeorigin-marketplace
```

[Privacy](https://edgeorigin.app/privacy) · [Terms](https://edgeorigin.app/terms)
