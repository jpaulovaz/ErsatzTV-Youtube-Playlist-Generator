const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {
  sanitizeJsRuntimeName,
  getYtDlpJsRuntimeArg,
  getEffectiveCookiesPath,
  getEjsRemoteComponents,
  buildYtDlpCommonArgs,
  classifyYtDlpEnvironmentError
} = require('../src/ytDlpUtils');

function config() {
  return {
    paths: {
      cookiesPath: '/global/cookies.txt',
      ffmpegPath: '/usr/bin/ffmpeg'
    },
    downloads: {
      userAgent: 'UA-Test',
      jsRuntimeMode: 'deno',
      jsRuntimePath: '',
      jsRuntimeCustomName: 'deno',
      ejsComponents: 'ejs:github'
    }
  };
}

test('yt-dlp common args use PATH runtime and both official EJS sources with Deno', () => {
  const args = buildYtDlpCommonArgs(config(), { cookiesPath: '/library/cookies.txt' });
  assert.deepEqual(args, [
    '--js-runtimes', 'deno',
    '--remote-components', 'ejs:github',
    '--remote-components', 'ejs:npm',
    '--cookies', '/library/cookies.txt',
    '--add-header', 'User-Agent: UA-Test',
    '--ffmpeg-location', '/usr/bin',
    '--no-color'
  ]);
});

test('missing standard runtime path falls back to PATH instead of forcing a dead binary', () => {
  const value = config();
  value.downloads.jsRuntimePath = '/definitely/missing/deno';
  assert.equal(getYtDlpJsRuntimeArg(value), 'deno');
});

test('existing explicit runtime path is preserved', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ersatz-runtime-'));
  const runtime = path.join(dir, 'deno');
  fs.writeFileSync(runtime, 'stub');
  const value = config();
  value.downloads.jsRuntimePath = runtime;
  assert.equal(getYtDlpJsRuntimeArg(value), `deno:${runtime}`);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('yt-dlp helpers sanitize custom runtimes and fall back to global cookies', () => {
  const value = config();
  value.downloads.jsRuntimeMode = 'custom';
  value.downloads.jsRuntimeCustomName = 'bun; rm -rf /';
  value.downloads.jsRuntimePath = '/opt/bun';
  assert.equal(sanitizeJsRuntimeName(value.downloads.jsRuntimeCustomName), 'bunrm-rf');
  assert.equal(getYtDlpJsRuntimeArg(value), 'bunrm-rf:/opt/bun');
  assert.equal(getEffectiveCookiesPath(value, {}), '/global/cookies.txt');
});

test('EJS npm configuration falls back to github when runtime cannot fetch npm components', () => {
  const value = config();
  value.downloads.jsRuntimeMode = 'node';
  value.downloads.ejsComponents = 'ejs:npm';
  assert.deepEqual(getEjsRemoteComponents(value), ['ejs:github']);
});

test('classifies current YouTube EJS challenge failures as environment errors', () => {
  const result = classifyYtDlpEnvironmentError('WARNING: n challenge solving failed: Some formats may be missing. Only images are available for download');
  assert.equal(result.code, 'YTDLP_EJS_UNAVAILABLE');
});
