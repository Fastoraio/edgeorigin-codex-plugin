"""Check a local Codex installation in a disposable profile, without logging in."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile

from build_plugin import SOURCE, MCP, parse, read_file, require


def main():
    with tempfile.TemporaryDirectory(prefix="edgeorigin-codex-") as home:
        env = {k: os.environ[k] for k in ("PATH", "SYSTEMROOT", "PATHEXT", "TEMP", "TMP")
               if k in os.environ}
        env.update(HOME=home, USERPROFILE=home, CODEX_HOME=home, XDG_CONFIG_HOME=home)

        executable = shutil.which("codex")
        require(executable, "Codex CLI must be on PATH")

        def codex(*args):
            return subprocess.check_output(
                [executable, *args], cwd=SOURCE.parents[1], env=env, text=True,
                stdin=subprocess.DEVNULL, timeout=30,
            )

        version = parse(read_file("plugin.json"))["version"]
        print(codex("--version").strip())
        codex("plugin", "marketplace", "add", ".")
        codex("plugin", "add", "edgeorigin@edgeorigin-marketplace")
        installed = json.loads(codex("plugin", "list", "--json"))["installed"]
        require(any(p["pluginId"] == "edgeorigin@edgeorigin-marketplace" and
                    p["version"] == version and p["enabled"] for p in installed),
                "Wrong local version or plugin disabled")
        # Successful installation alone can mask a dropped MCP declaration.
        server = json.loads(codex("mcp", "get", "edgeorigin", "--json"))
        require(server["enabled"] and server["transport"]["url"] == MCP and
                server["transport"]["type"] == "streamable_http", "MCP transport missing")
        print(f"EdgeOrigin {version} enabled. Local MCP address verified. OAuth not tested.")


if __name__ == "__main__":
    main()
