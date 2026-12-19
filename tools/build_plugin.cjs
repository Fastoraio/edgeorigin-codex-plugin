'use strict';
/**
 * Build and validate EdgeOrigin ZIP archives for:
 *  1) OpenAI Plugin Directory submission (EdgeOrigin-<version>-Directory.zip)
 *  2) Local Codex CLI / Desktop testing  (EdgeOrigin-<version>-Local-Codex.zip)
 *
 * Pure Node.js (no Python required). Uses deterministic POSIX-path ZIP entries.
 */
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const SOURCE = path.join(ROOT, 'plugins', 'edgeorigin');
const SKILL = 'skills/manage-edgeorigin/SKILL.md';
const ICON = 'assets/icon.png';
const FILES = ['plugin.json', 'mcp.json', ICON, SKILL];
const LOCAL_FILES = [
  '.agents/plugins/marketplace.json',
  'plugins/edgeorigin/plugin.json',
  'plugins/edgeorigin/.codex-plugin/plugin.json',
  'plugins/edgeorigin/mcp.json',
  'plugins/edgeorigin/.mcp.json',
  'plugins/edgeorigin/assets/icon.png',
  'plugins/edgeorigin/skills/manage-edgeorigin/SKILL.md',
  'plugins/edgeorigin/README.md',
  'EdgeOrigin.cmd',
  'README.md',
  'CHANGELOG.md',
  'tools/connection.cjs',
  'tools/status.cjs',
];
const SITE = 'https://edgeorigin.app';
const MCP = SITE + '/mcp/agents';
const OAUTH = SITE + '/oauth/agents/';
const SCHEMA = 'https://agent-plugins.org/schemas/1.0.0/';

function requireCond(cond, msg) {
  if (!cond) throw new Error(msg);
}

function readEntry(rel, base = SOURCE) {
  const full = path.join(base, ...rel.split('/'));
  const st = fs.lstatSync(full);
  requireCond(!st.isSymbolicLink(), `Refusing symlink in ${rel}`);
  const raw = fs.readFileSync(full);
  if (rel.endsWith('.png')) return raw;
  return Buffer.from(raw.toString('utf8').replace(/\r\n/g, '\n'), 'utf8');
}

function hostedMcp(raw) {
  const mcp = JSON.parse(raw.toString('utf8'));
  requireCond(
    mcp.$schema === SCHEMA + 'mcp.schema.json' &&
      mcp.mcpServers &&
      Object.keys(mcp.mcpServers).length === 1 &&
      mcp.mcpServers.edgeorigin &&
      mcp.mcpServers.edgeorigin.type === 'streamable-http' &&
      mcp.mcpServers.edgeorigin.url === MCP,
    'Unexpected CLI MCP configuration'
  );
  mcp.mcpServers.edgeorigin.extensions = {
    'com.openai': {
      auth: {
        type: 'oauth',
        authorizationUrl: OAUTH + 'authorize',
        tokenUrl: OAUTH + 'token',
        client: { mode: 'dcr' },
        registrationUrl: OAUTH + 'register',
        baseScopes: ['read'],
        defaultScopes: ['read', 'draft', 'publish', 'full_site_control'],
      },
    },
  };
  return Buffer.from(JSON.stringify(mcp, null, 2) + '\n', 'utf8');
}

function validate(files) {
  const manifest = JSON.parse(files['plugin.json'].toString('utf8'));
  const version = manifest.version;
  requireCond(
    manifest.name === 'edgeorigin' && /^(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){2}$/.test(version),
    'Invalid identity or version'
  );
  requireCond(manifest.$schema === SCHEMA + 'plugin.schema.json', 'Wrong plugin schema');
  const ext = manifest.extensions['com.openai'];
  requireCond(!('apps' in manifest) && !('apps' in ext), 'Private app binding');
  const ui = ext.interface;
  for (const [field, limit] of [
    ['displayName', 30],
    ['shortDescription', 30],
    ['longDescription', 4000],
    ['developerName', 80],
    ['defaultPrompt', 128],
  ]) {
    requireCond(typeof ui[field] === 'string' && ui[field].trim().length > 0 && ui[field].trim().length <= limit, `Invalid ${field}`);
  }
  requireCond(ui.category === 'Productivity' && ui.developerName === manifest.author.name, 'Unexpected listing identity or category');
  for (const field of ['websiteURL', 'supportURL', 'privacyPolicyURL', 'termsOfServiceURL']) {
    requireCond(typeof ui[field] === 'string' && ui[field].startsWith(SITE + '/'), `Invalid ${field}`);
  }
  requireCond(
    ui.logo === './' + ICON &&
      ui.composerIcon === './' + ICON &&
      files[ICON].subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
    'Missing PNG asset'
  );
  const review = ext.review;
  requireCond(
    review.demo_recording_url.startsWith('https://drive.google.com/file/d/') && review.commerce_description.trim().length > 0,
    'Missing demo or commerce details'
  );
  requireCond(Array.isArray(ext.publication.countries) && ext.publication.countries.length === 0 && ext.publication.release_notes.trim().length > 0, 'Invalid publication metadata');
  for (const [kind, count] of [['positive', 5], ['negative', 3]]) {
    const group = review.test_cases[kind];
    requireCond(group.length === count && new Set(group.map((c) => c.prompt)).size === count, `Expected ${count} distinct ${kind} cases`);
    const keys = kind === 'positive' ? ['prompt', 'description', 'expected_behavior', 'tools_triggered'] : ['prompt', 'description'];
    requireCond(group.every((c) => keys.every((k) => typeof c[k] === 'string' && c[k].trim().length > 0)), `Incomplete ${kind} cases`);
  }

  const cli = JSON.parse(readEntry('.codex-plugin/plugin.json').toString('utf8'));
  for (const k of ['name', 'version', 'description']) {
    requireCond(cli[k] === manifest[k], `CLI and portable metadata disagree on ${k}`);
  }
  requireCond(cli.author.name === manifest.author.name, 'CLI and portable author disagree');
  requireCond(cli.mcpServers === './.mcp.json', 'CLI manifest must reference ./.mcp.json');
  const dotMcp = JSON.parse(readEntry('.mcp.json').toString('utf8'));
  requireCond(
    dotMcp.mcpServers?.edgeorigin?.type === 'http' && dotMcp.mcpServers?.edgeorigin?.url === MCP,
    'CLI .mcp.json endpoint mismatch'
  );

  const skill = files[SKILL].toString('utf8');
  requireCond(files[SKILL].length <= 1024 * 1024 && skill.startsWith('---\n'), 'Invalid skill header');
  const endIdx = skill.indexOf('\n---\n', 4);
  requireCond(endIdx > 0, 'Missing skill frontmatter closing delimiter');
  const header = skill.slice(4, endIdx);
  const body = skill.slice(endIdx + 5);
  requireCond(body.includes('site_get_context'), 'Missing site verification');
  requireCond(/^name:\s*manage-edgeorigin$/m.test(header) && /^description:\s*\S+/m.test(header), 'Invalid skill name or description');

  for (const name of FILES) {
    if (name !== ICON) {
      requireCond(
        !/(?:BEGIN [A-Z ]*PRIVATE KEY|Bearer [\w.-]{12,}|sk-[a-zA-Z0-9_-]{20,}|(?:client_secret|access_token|refresh_token)"\s*:)/i.test(
          files[name].toString('utf8')
        ),
        `Possible credential in ${name}`
      );
    }
  }
  return version;
}

// Deterministic stored-mode ZIP writer (matches Python zipfile.ZipFile default ZIP_STORED)
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function buildZipBuffer(entries) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const [name, data] of Object.entries(entries)) {
    const nameBuf = Buffer.from(name, 'utf8');
    const crc = crc32(data);
    const local = Buffer.alloc(30 + nameBuf.length);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4); // version needed
    local.writeUInt16LE(0x0800, 6); // UTF-8 flag
    local.writeUInt16LE(0, 8); // stored
    local.writeUInt16LE(0, 10); // mod time (00:00:00)
    local.writeUInt16LE(0x0021, 12); // mod date (1980-01-01)
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    nameBuf.copy(local, 30);
    locals.push(local, data);

    const central = Buffer.alloc(46 + nameBuf.length);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE((3 << 8) | 20, 4); // UNIX + 2.0
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(0, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0x0021, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE((0o100644 << 16) >>> 0, 38);
    central.writeUInt32LE(offset, 42);
    nameBuf.copy(central, 46);
    centrals.push(central);

    offset += local.length + data.length;
  }
  const cdSize = centrals.reduce((sum, b) => sum + b.length, 0);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(Object.keys(entries).length, 8);
  eocd.writeUInt16LE(Object.keys(entries).length, 10);
  eocd.writeUInt32LE(cdSize, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);
  return Buffer.concat([...locals, ...centrals, eocd]);
}

function writeArchive(destDir, filename, entries) {
  fs.mkdirSync(destDir, { recursive: true });
  const outPath = path.join(destDir, filename);
  const buf = buildZipBuffer(entries);
  fs.writeFileSync(outPath, buf);
  const hash = crypto.createHash('sha256').update(buf).digest('hex');
  console.log(hash, outPath, `(${buf.length} bytes, ${Object.keys(entries).length} files)`);
  return outPath;
}

function main() {
  const idx = process.argv.indexOf('--out-dir');
  const outDir = path.resolve(idx >= 0 && process.argv[idx + 1] ? process.argv[idx + 1] : path.join(ROOT, 'dist'));
  requireCond(!outDir.startsWith(SOURCE), 'Build outside the plugin source');

  const dirFiles = {};
  for (const name of FILES) dirFiles[name] = readEntry(name);
  dirFiles['mcp.json'] = hostedMcp(dirFiles['mcp.json']);
  const version = validate(dirFiles);
  writeArchive(outDir, `EdgeOrigin-${version}-Directory.zip`, dirFiles);

  const localEntries = {};
  for (const rel of LOCAL_FILES) {
    if (fs.existsSync(path.join(ROOT, ...rel.split('/')))) {
      localEntries[rel] = readEntry(rel, ROOT);
    }
  }
  writeArchive(outDir, `EdgeOrigin-${version}-Local-Codex.zip`, localEntries);
}

main();
