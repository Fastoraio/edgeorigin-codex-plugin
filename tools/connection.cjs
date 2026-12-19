'use strict';
const { version } = require('../plugins/edgeorigin/plugin.json');
const { checkSite } = require('./status.cjs');
const { spawnSync } = require('node:child_process');
const readline = require('node:readline/promises');
const endpoint = 'https://edgeorigin.app/mcp/agents';
const manage = 'https://edgeorigin.app/oauth/agents/connections';

// Only constant arguments are passed to cmd.exe (needed for npm's codex.cmd).
function run(args, capture = false) {
  const windows = process.platform === 'win32';
  const result = spawnSync(windows ? 'cmd.exe' : 'codex',
    windows ? ['/d', '/c', 'codex', ...args] : args,
    { encoding: 'utf8', stdio: capture ? ['ignore','pipe','pipe'] : 'inherit' });
  if (result.error || result.status !== 0)
    throw Error('Codex command failed or was cancelled. Check your CLI installation and profile. No automatic retry.');
  return capture ? result.stdout : '';
}
function inspect(exec) {
  const server = JSON.parse(exec(['mcp','get','edgeorigin','--json'], true));
  const t = server.transport;
  if (server.name !== 'edgeorigin' || !server.enabled || t?.type !== 'streamable_http' ||
      t.url !== endpoint || t.bearer_token_env_var || t.http_headers_helper ||
      Object.keys(t.http_headers || {}).length || Object.keys(t.env_http_headers || {}).length)
    throw Error('This profile does not use the standard EdgeOrigin OAuth connector. No changes made.');
}
function apply(choice, exec = run) {
  inspect(exec);
  if (choice === '3') {
    exec(['mcp','logout','edgeorigin']);
    return 'Local logout completed. Check server grants separately at ' + manage;
  }
  if (!['1','2'].includes(choice)) throw Error('No action selected.');
  // Do not log out first. Let the browser authorize the new grant.
  exec(['mcp','login','edgeorigin','--scopes',choice === '1' ? 'read' : 'read,draft','--oauth-client-registration','dcr']);
  return 'Login finished. Checking the website now. Compare the domain with your selection before editing.';
}
async function main() {
  if (process.argv[2] === '--status') {
    inspect(run);
    console.log(await checkSite());
    return;
  }
  const servers = JSON.parse(run(['mcp','list','--json'],true));
  if (!servers.some(s => s.name === 'edgeorigin')) {
    const markets = JSON.parse(run(['plugin','marketplace','list','--json'],true)).marketplaces;
    const prior = markets.find(m => m.name === 'edgeorigin-marketplace');
    const root = require('node:path').resolve(__dirname,'..');
    if (prior && prior.root !== root)
      throw Error('EdgeOrigin is registered from another location. Check that marketplace first. No changes made.');
    const prompt = readline.createInterface({input:process.stdin,output:process.stdout});
    let answer;
    try { answer = await prompt.question('Install EdgeOrigin ' + version + ' in this local Codex profile? Type INSTALL to continue: '); }
    finally { prompt.close(); }
    if (answer !== 'INSTALL') return;
    process.chdir(root);
    if (!prior) run(['plugin','marketplace','add','.']);
    run(['plugin','add','edgeorigin@edgeorigin-marketplace']);
  }
  inspect(run);
  console.log('EdgeOrigin ' + version + ' | Local Codex profile only\nStop active site tasks before switching. Select the site in your browser.\n1  Connect or switch to read only\n2  Connect or switch to read and create drafts\n3  Disconnect locally\n4  Manage server grants\n5  Check the connected website and access (read only)\nEnter  Cancel');
  const ui = readline.createInterface({input:process.stdin,output:process.stdout});
  let choice;
  try {
    choice = (await ui.question('Choose an option: ')).trim();
    if (choice === '5') {
      console.log(await checkSite());
      return;
    }
    if (choice === '4') {
      console.log(manage);
      if (process.platform === 'win32') spawnSync('explorer.exe',[manage]);
      return;
    }
    if (!['1','2','3'].includes(choice)) return;
    if (choice === '3' && await ui.question('Type LOGOUT to disconnect edgeorigin in this profile: ') !== 'LOGOUT') return;
  } finally { ui.close(); }
  console.log(apply(choice));
  if (choice !== '3') {
    inspect(run);
    console.log(await checkSite());
  }
}
module.exports = { apply };
if (require.main === module) main().catch(e => {console.error(e instanceof SyntaxError ? 'Cannot read Codex configuration.' : e.message);process.exitCode=1;});
