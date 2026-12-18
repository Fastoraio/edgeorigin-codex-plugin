# EdgeOrigin for Codex

## 1.1.0

- Open EdgeOrigin.cmd on Windows to connect, switch the local site, change permissions, log out or open server grants. Other systems can run `node tools/connection.cjs`.
- Check the configured MCP address before login. A different endpoint or custom authentication stops the switch.
- Check the domain again after login. A new site requires fresh resource IDs and confirmation.
- No changes to the shared MCP service, database or existing review submission.

## 1.0.0

Initial single-site OAuth plugin. To roll back a local installation, register the previous marketplace folder again and install its plugin. Restoring a package does not restore old permissions.
