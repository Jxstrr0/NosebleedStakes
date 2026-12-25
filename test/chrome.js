// Opens the real game in Chrome, for the tests that play it. It drives Chrome directly, so there's nothing to install.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, extname } from 'node:path';
import { KEY } from '../careers.js';

const chrome = [process.env.CHROME_BIN, '/usr/bin/google-chrome', '/opt/pw-browsers/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => p && existsSync(p));
const ROOT = new URL('../', import.meta.url).pathname, TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.png': 'image/png' };
export const skip = !chrome && !process.env.CI && 'no Chrome on this machine'; // never skipped on GitHub

// Returns visit(what, saved, address, play, arg): a fresh phone with that career saved on it (or null) opens the game at
// that address and runs `play(arg)` inside the page. You get back what it returned. Any slip on the page fails the test.
export async function openChrome(t) {
  assert.ok(chrome, 'Chrome is missing');
  const server = createServer((q, r) => { try { const p = decodeURIComponent(q.url.split('?')[0]), file = readFileSync(join(ROOT, p === '/' ? 'index.html' : p)); r.setHeader('content-type', TYPES[extname(p) || '.html'] || 'text/plain'); r.end(file); } catch { r.statusCode = 404; r.end(); } }).listen(0, '127.0.0.1');
  const home = mkdtempSync(join(tmpdir(), 'nbs-')), browser = spawn(chrome, ['--headless=new', '--no-sandbox', '--mute-audio', '--host-resolver-rules=MAP *.cloudflareinsights.com ~NOTFOUND', '--no-proxy-server', /* a test isn't a visit */ '--remote-debugging-port=0', `--user-data-dir=${home}`, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=390,844', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  t.after(async () => { server.close(); const gone = new Promise(ok => browser.once('exit', ok)); browser.kill(); await gone;
    // Chrome's helpers can still be writing for a moment after it stops. rmSync's own retries don't clear out new files, so start over instead.
    // Leftover files say nothing about the game, so after five seconds leave them behind rather than fail the test.
    for (let i = 0; ; i++) try { rmSync(home, { recursive: true, force: true }); break; } catch { if (i === 20) break; await new Promise(ok => setTimeout(ok, 250)); } });
  const address = await new Promise((ok, no) => { let said = ''; browser.on('error', no).on('exit', () => no(new Error(`Chrome stopped: ${said}`))); browser.stderr.on('data', d => { said += d; const m = said.match(/listening on (ws:\S+)/); if (m) ok(m[1]); }); });
  const socket = new WebSocket(address); await new Promise((ok, no) => { socket.onopen = ok; socket.onerror = no; }); let id = 0; const waiting = {}, slips = {};
  socket.onmessage = ({ data }) => { const m = JSON.parse(data); if (m.id) { waiting[m.id](m); delete waiting[m.id]; } else if (m.method === 'Runtime.exceptionThrown') (slips[m.sessionId] ??= []).push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); };
  const send = (method, params = {}, sessionId) => new Promise((ok, no) => { waiting[++id] = m => m.error ? no(new Error(`${method}: ${m.error.message}`)) : ok(m.result); socket.send(JSON.stringify({ id, method, params, sessionId })); });
  return async (what, saved, address, play, arg) => {
    const { browserContextId } = await send('Target.createBrowserContext'), { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId }), { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    await send('Runtime.enable', {}, sessionId); await send('Page.enable', {}, sessionId); if (saved) await send('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem(${JSON.stringify(KEY)}, ${JSON.stringify(JSON.stringify(saved))})` }, sessionId);
    await send('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/${address}` }, sessionId);
    await new Promise(ok => setTimeout(ok, 300)); // the old blank page goes first
    const out = await send('Runtime.evaluate', { expression: `(${play})(${JSON.stringify(arg)})`, awaitPromise: true, returnByValue: true }, sessionId);
    assert.deepEqual(slips[sessionId] ?? [], [], what); assert.ok(!out.exceptionDetails, `${what}: ${out.exceptionDetails?.exception?.description}`);
    await send('Target.disposeBrowserContext', { browserContextId }); return out.result.value;
  };
}
