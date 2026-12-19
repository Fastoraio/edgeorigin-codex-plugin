'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { apply } = require('./connection.cjs');
const { summarize } = require('./status.cjs');

function profile(overrides = {}) {
  const calls = [];
  const exec = (args) => {
    calls.push(args);
    if (args[1] === 'get') return JSON.stringify({
      name: 'edgeorigin', enabled: true,
      transport: { type: 'streamable_http', url: 'https://edgeorigin.app/mcp/agents', ...overrides },
    });
  };
  return { calls, exec };
}

test('Login requests all supported EdgeOrigin scope tiers with no implicit logout', () => {
  for (const [choice, scope] of [
    ['1', 'read'],
    ['2', 'read,draft'],
    ['3', 'read,publish'],
    ['4', 'read,full_site_control'],
  ]) {
    const { calls, exec } = profile();
    apply(choice, exec);
    assert.equal(calls.length, 2);
    assert.deepEqual(calls[1], ['mcp', 'login', 'edgeorigin', '--scopes', scope, '--oauth-client-registration', 'dcr']);
  }
});

test('Local logout does not remove the plugin', () => {
  const { calls, exec } = profile();
  apply('5', exec);
  assert.deepEqual(calls[1], ['mcp', 'logout', 'edgeorigin']);
  assert.equal(calls.length, 2);
});

test('Refuse unrelated MCP addresses and custom authentication', () => {
  for (const overrides of [
    { url: 'https://edgeorigin.app/mcp' },
    { url: 'https://wrong.example/mcp/agents' },
    { http_headers: { custom: 'unexpected' } },
    { bearer_token_env_var: 'CUSTOM' },
  ]) {
    const { calls, exec } = profile(overrides);
    assert.throws(() => apply('4', exec));
    assert.equal(calls.length, 1);
  }
});

const response = data => ({ content: [{ type: 'text', text: JSON.stringify(data) }] });

test('Status summarizes all four scope tiers using allowlisted connection data only', () => {
  const canonicalUrl = 'https://one.example';
  for (const [scope, expected] of [
    ['read', /Read only/],
    ['draft', /create private drafts/],
    ['publish', /edit and publish content/],
    ['full_site_control', /Full site control/],
  ]) {
    const connection = {
      reference: 'abcdef0123456789',
      scope,
      availableTools: ['site_get_context', 'post_update'],
      manageUrl: 'https://wrong.example',
    };
    const output = summarize(response({ canonicalUrl, connection, name: 'unexpected' }));
    assert.match(output, /Connected website: one.example/);
    assert.match(output, expected);
    assert.match(output, /edgeorigin\.app\/oauth\/agents\/connections\?ref=abcdef0123456789/);
    assert.doesNotMatch(output, /wrong|unexpected/);
  }
  assert.doesNotMatch(summarize(response({ canonicalUrl })), /Full site control/);
  for (const invalid of [
    {},
    { isError: true },
    response({ canonicalUrl: 'http://host.example' }),
    response({ canonicalUrl: 'https://example.org/path' }),
  ]) {
    assert.throws(() => summarize(invalid));
  }
});
