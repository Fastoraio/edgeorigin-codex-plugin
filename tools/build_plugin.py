"""Build EdgeOrigin ZIP archives for OpenAI Directory submission and local Codex testing.

Usage: python3 tools/build_plugin.py --out-dir dist
This checks the local package only. It never connects an account or submits a release.
"""
import argparse
import hashlib
import io
import json
from pathlib import Path
import re
import zipfile

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "plugins" / "edgeorigin"
SKILL = "skills/manage-edgeorigin/SKILL.md"
ICON = "assets/icon.png"
FILES = ("plugin.json", "mcp.json", ICON, SKILL)
LOCAL_FILES = (
    ".agents/plugins/marketplace.json",
    "plugins/edgeorigin/plugin.json",
    "plugins/edgeorigin/.codex-plugin/plugin.json",
    "plugins/edgeorigin/mcp.json",
    "plugins/edgeorigin/.mcp.json",
    "plugins/edgeorigin/assets/icon.png",
    "plugins/edgeorigin/skills/manage-edgeorigin/SKILL.md",
    "plugins/edgeorigin/README.md",
    "EdgeOrigin.cmd",
    "README.md",
    "CHANGELOG.md",
    "tools/connection.cjs",
    "tools/status.cjs",
)
SITE = "https://edgeorigin.app"
MCP = SITE + "/mcp/agents"
OAUTH = SITE + "/oauth/agents/"
SCHEMA = "https://agent-plugins.org/schemas/1.0.0/"


def require(condition, message):
    if not condition:
        raise ValueError(message)


def unique_keys(pairs):
    result = dict(pairs)
    require(len(result) == len(pairs), "Duplicate JSON keys")
    return result


def parse(data):
    return json.loads(data.decode("utf-8"), object_pairs_hook=unique_keys)


def read_file(name, base=SOURCE):
    path = base / name
    require(path.resolve() == path, f"Refusing symlink in {name}")
    raw = path.read_bytes()
    return raw if name.endswith(".png") else raw.replace(b"\r\n", b"\n")


def hosted_mcp(raw):
    # The Codex CLI reads the strict portable transport from the Git checkout.
    # The OpenAI directory requires explicit OAuth. Local Codex reads transport only.
    mcp = parse(raw)
    require(mcp == {
        "$schema": SCHEMA + "mcp.schema.json",
        "mcpServers": {"edgeorigin": {"type": "streamable-http", "url": MCP}},
    }, "Unexpected CLI MCP configuration")
    mcp["mcpServers"]["edgeorigin"]["extensions"] = {"com.openai": {"auth": {
        "type": "oauth",
        "authorizationUrl": OAUTH + "authorize",
        "tokenUrl": OAUTH + "token",
        "client": {"mode": "dcr"},
        "registrationUrl": OAUTH + "register",
        "baseScopes": ["read"],
        "defaultScopes": ["read", "draft", "publish", "full_site_control"],
    }}}
    return (json.dumps(mcp, indent=2) + "\n").encode("utf-8")


def validate(files):
    manifest = parse(files["plugin.json"])
    version = manifest["version"]
    require(manifest["name"] == "edgeorigin" and
            re.fullmatch(r"(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){2}", version), "Invalid identity or version")
    require(manifest["$schema"] == SCHEMA + "plugin.schema.json", "Wrong plugin schema")
    ext = manifest["extensions"]["com.openai"]
    require("apps" not in manifest and "apps" not in ext, "Private app binding")
    ui = ext["interface"]
    for field, limit in (("displayName", 30), ("shortDescription", 30), ("longDescription", 4000),
                         ("developerName", 80), ("defaultPrompt", 128)):
        require(0 < len(ui[field].strip()) <= limit, f"Invalid {field}")
    require(ui["category"] == "Productivity" and ui["developerName"] == manifest["author"]["name"],
            "Unexpected listing identity or category")
    for field in ("websiteURL", "supportURL", "privacyPolicyURL", "termsOfServiceURL"):
        require(ui[field].startswith(SITE + "/"), f"Invalid {field}")
    require(ui["logo"] == ui["composerIcon"] == "./" + ICON and
            files[ICON].startswith(b"\x89PNG\r\n\x1a\n"), "Missing PNG asset")
    review = ext["review"]
    require(review["demo_recording_url"].startswith("https://drive.google.com/file/d/") and
            review["commerce_description"].strip(), "Missing demo or commerce details")
    require(ext["publication"]["countries"] == [] and ext["publication"]["release_notes"].strip(),
            "Check intended worldwide distribution and release notes")
    cases = review["test_cases"]
    for kind, count in (("positive", 5), ("negative", 3)):
        group = cases[kind]
        require(len(group) == count and len({c["prompt"] for c in group}) == count,
                f"Expected {count} distinct {kind} cases")
        keys = ["prompt", "description"]
        if kind == "positive":
            keys.extend(["expected_behavior", "tools_triggered"])
        require(all(c[k].strip() for c in group for k in keys), f"Incomplete {kind} cases")

    cli = parse(read_file(".codex-plugin/plugin.json"))
    require(all(cli[k] == manifest[k] for k in ("name", "version", "author", "description")),
            "CLI and portable metadata disagree")
    require(cli["mcpServers"] == "./.mcp.json", "CLI manifest must reference ./.mcp.json")
    require(parse(read_file(".mcp.json"))["mcpServers"] ==
            {"edgeorigin": {"type": "http", "url": MCP}}, "CLI endpoint mismatch")

    skill = files[SKILL].decode("utf-8")
    require(len(files[SKILL]) <= 1024 * 1024 and skill.startswith("---\n"), "Invalid skill header")
    header, delimiter, body = skill[4:].partition("\n---\n")
    require(delimiter and "site_get_context" in body, "Missing site verification")
    # Support only the simple one-line name and description used by this project.
    fields = unique_keys([line.split(": ", 1) for line in header.splitlines() if line.strip()])
    require(fields["name"] == "manage-edgeorigin" and fields["description"].strip(),
            "Invalid skill name or description")
    for name in FILES:
        if name != ICON:
            require(not re.search(rb"(?i)BEGIN [A-Z ]*PRIVATE KEY|Bearer [\w.-]{12,}|"
                                  rb"sk-[a-zA-Z0-9_-]{20,}|(?:client_secret|access_token|refresh_token)\x22\s*:",
                                  files[name]), f"Possible credential in {name}")
    return version


def write_zip(destination, filename, entries):
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as archive:
        for name, content in entries.items():
            info = zipfile.ZipInfo(name, (1980, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, content)
    with zipfile.ZipFile(buf) as archive:
        require(archive.namelist() == list(entries.keys()) and archive.testzip() is None, "Invalid archive")
        require(all(archive.read(name) == data for name, data in entries.items()), "ZIP mismatch")
    destination.mkdir(parents=True, exist_ok=True)
    path = destination / filename
    require(not path.is_symlink(), "Refusing output symlink")
    data = buf.getvalue()
    path.write_bytes(data)
    print(hashlib.sha256(data).hexdigest(), path)


def build(destination):
    require(SOURCE not in (destination, *destination.parents), "Build outside the plugin source")
    files = {name: read_file(name) for name in FILES}
    files["mcp.json"] = hosted_mcp(files["mcp.json"])
    version = validate(files)
    write_zip(destination, f"EdgeOrigin-{version}-Directory.zip", files)

    local_entries = {}
    for rel in LOCAL_FILES:
        if (ROOT / rel).exists():
            local_entries[rel] = read_file(rel, base=ROOT)
    write_zip(destination, f"EdgeOrigin-{version}-Local-Codex.zip", local_entries)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out-dir", type=Path, required=True)
    build(parser.parse_args().out_dir.resolve())
