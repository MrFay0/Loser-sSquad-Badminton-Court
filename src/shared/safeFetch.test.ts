import assert from 'node:assert/strict';
import test from 'node:test';
import { parseJsonSafe } from './safeFetch';

test('parseJsonSafe parses valid 200 JSON responses', async () => {
  const res = new Response(JSON.stringify({ ok: true, value: 42 }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
  const result = await parseJsonSafe<{ ok: boolean; value: number }>(res);
  assert.equal(result.ok, true);
  assert.equal(result.status, 200);
  assert.equal(result.isHtml, false);
  assert.deepEqual(result.data, { ok: true, value: 42 });
});

test('parseJsonSafe extracts error message from non-2xx JSON responses', async () => {
  const res = new Response(JSON.stringify({ error: 'Not enough coins.' }), {
    status: 400,
    headers: { 'content-type': 'application/json' },
  });
  const result = await parseJsonSafe<{ error: string }>(res);
  assert.equal(result.ok, false);
  assert.equal(result.status, 400);
  assert.equal(result.isHtml, false);
  assert.equal(result.errorMessage, 'Not enough coins.');
});

test('parseJsonSafe flags HTML SPA fallback without throwing SyntaxError', async () => {
  const html = '<html> <head><title>App</title></head><body><div>SPA</div></body></html>';
  const res = new Response(html, {
    status: 200,
    headers: { 'content-type': 'text/html; charset=utf-8' },
  });
  const result = await parseJsonSafe<{ token?: string }>(res);
  assert.equal(result.ok, false);
  assert.equal(result.isHtml, true);
  assert.equal(result.data, null);
  assert.match(result.errorMessage ?? '', /HTML page instead of JSON/);
});

test('parseJsonSafe detects <!doctype html> even without text/html header', async () => {
  const res = new Response('<!doctype html><html><body>Fallback</body></html>', {
    status: 404,
  });
  const result = await parseJsonSafe<unknown>(res);
  assert.equal(result.ok, false);
  assert.equal(result.isHtml, true);
  assert.equal(result.data, null);
});

test('parseJsonSafe handles empty or malformed non-HTML bodies gracefully', async () => {
  const emptyRes = new Response('   ', { status: 502 });
  const emptyParsed = await parseJsonSafe<unknown>(emptyRes);
  assert.equal(emptyParsed.ok, false);
  assert.equal(emptyParsed.isHtml, false);
  assert.match(emptyParsed.errorMessage ?? '', /Empty response/);

  const badJsonRes = new Response('not-json-at-all', { status: 500 });
  const badParsed = await parseJsonSafe<unknown>(badJsonRes);
  assert.equal(badParsed.ok, false);
  assert.equal(badParsed.isHtml, false);
  assert.match(badParsed.errorMessage ?? '', /Invalid JSON response/);
});
