# EdgeOrigin for Codex

## 1.2.0

- Verify the connected domain through the real context tool. The Windows helper adds option 5 and a read-only status command.
- Match a connection in the signed-in browser, approve a website change, then verify the new site and permissions after refresh. This requires connector version 1.2.
- Stop if access is unavailable, a website differs or a connection reference is stale. Keep the plugin limited to reading and private post drafts.
- Build the single-plugin directory archive from the same source while keeping explicit OpenAI OAuth settings out of the local CLI transport.

## 1.1.0

- Open EdgeOrigin.cmd on Windows to connect, switch the local site, change permissions, log out or open server grants. Other systems can run `node tools/connection.cjs`.
- Check the configured MCP address before login. A different endpoint or custom authentication stops the switch.
- Check the domain again after login. A new site requires fresh resource IDs and confirmation.
- No changes to the shared MCP service, database or existing review submission.

## 1.0.0

Initial single-site OAuth plugin. To roll back a local installation, register the previous marketplace folder again and install its plugin. Restoring a package does not restore old permissions.
