'use strict';
// A local, read-only Codex app-server call. No model turn and no token access.
const { spawn } = require('node:child_process');
const { createInterface } = require('node:readline');

const SCOPE_LABELS = {
  read: 'Read only',
  draft: 'Read and create private drafts',
  publish: 'Read, edit and publish content, pages, media and SEO',
  full_site_control: 'Full site control',
};

function summarize(result) {
  const text = result?.content?.find(item => item.type === 'text')?.text;
  if (result?.isError || !text) throw Error('Site check failed.');
  const context = JSON.parse(text);
  const url = new URL(context.canonicalUrl);
  if (url.protocol !== 'https:' || !url.hostname || url.username || url.password ||
      url.port || url.search || url.hash || url.pathname !== '/') throw Error('No verified domain.');
  const output = ['Connected website: ' + url.hostname];
  const info = context.connection;
  if (info && typeof info.reference === 'string' && /^[0-9a-f]{16}$/.test(info.reference) &&
      Object.prototype.hasOwnProperty.call(SCOPE_LABELS, info.scope) && Array.isArray(info.availableTools)) {
    const label = SCOPE_LABELS[info.scope];
    output.push('Access: ' + label + ' (' + info.availableTools.length + ' tools)');
    output.push('Manage: https://edgeorigin.app/oauth/agents/connections?ref=' + info.reference);
  } else {
    output.push('Read succeeded. Check additional permissions in Agent Connections.');
  }
  return output.join('\n');
}

function checkSite() {
  const windows = process.platform === 'win32';
  const child = spawn(windows ? 'cmd.exe' : 'codex',
    windows ? ['/d', '/c', 'codex', 'app-server'] : ['app-server'],
    { stdio: ['pipe', 'pipe', 'ignore'] });
  return new Promise((resolve, reject) => {
    const input = createInterface({ input: child.stdout });
    const timer = setTimeout(fail, 30000);
    let done = false;
    function finish(message) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      input.close();
      child.stdin.end();
      child.kill();
      if (message) resolve(message);
      else reject(Error('Could not verify the site. Check this local profile, Codex version and sign-in. No site was selected.'));
    }
    function fail() { finish(); }
    function send(id, method, params) {
      child.stdin.write(JSON.stringify({ id, method, params }) + '\n');
    }
    child.on('error', fail);
    child.on('exit', fail);
    child.stdin.on('error', fail);
    input.on('line', line => {
      if (done) return;
      try {
        const msg = JSON.parse(line);
        if (msg.id == null) return;
        if (msg.error || msg.method) return fail();
        if (msg.id === 1) {
          send(undefined, 'initialized', {});
          send(2, 'thread/start', { cwd: process.cwd(), ephemeral: true });
        } else if (msg.id === 2 && msg.result?.thread?.id) {
          send(3, 'mcpServer/tool/call', {
            threadId: msg.result.thread.id, server: 'edgeorigin', tool: 'site_get_context', arguments: {},
          });
        } else if (msg.id === 3) finish(summarize(msg.result));
        else fail();
      } catch { fail(); }
    });
    send(1, 'initialize', { clientInfo: { name: 'edgeorigin_status', version: '1.3.0' } });
  });
}
module.exports = { checkSite, summarize };
