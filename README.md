# EdgeOrigin for Codex

Connect one EdgeOrigin website to Codex. Review posts, inspect pages and media, or create a private draft with permission. This free plugin includes the `manage-edgeorigin` skill and a remote MCP connector.

[Setup guide](https://edgeorigin.app/docs/api-overview) · [Watch the demo](https://drive.google.com/file/d/1evfHIIbbMuGi3XxLsdBPBC-xkqa1gDqf/view?usp=drive_link) · [Manage access](https://edgeorigin.app/oauth/agents/connections)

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

Select your website on **edgeorigin.app** even if it uses a custom domain. Available options depend on your role and site policy. Read access can include unpublished content. Publishing and full site control grant additional capabilities, including potentially destructive changes. Never share passwords, tokens or callback URLs in chat.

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

## Troubleshooting

- **Already using MCP?** Check `codex mcp list` first. Avoid duplicate registrations. If a server named `edgeorigin` already points to another endpoint, keep it intact and use a separate profile. The existing `/mcp` connection is independent.
- **Unknown command or flag?** Update Codex CLI and check `codex plugin --help` and `codex mcp login --help`.
- **Wrong website or account?** Stop, revoke the old connection, sign in to the correct EdgeOrigin account in your browser and repeat login. Check site membership if your domain is missing.
- **Need help?** [Contact EdgeOrigin](https://edgeorigin.app/contact) with the Codex version and a redacted error message.

## Disconnect

Revoke the grant in [EdgeOrigin Connections](https://edgeorigin.app/oauth/agents/connections) before removing the plugin. This does not undo previous edits.

```sh
codex mcp logout edgeorigin
codex plugin remove edgeorigin@edgeorigin-marketplace
codex plugin marketplace remove edgeorigin-marketplace
```

[Privacy](https://edgeorigin.app/privacy) · [Terms](https://edgeorigin.app/terms)
