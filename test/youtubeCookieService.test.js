const test = require('node:test');
const assert = require('node:assert/strict');
const {
  normalizeCookieText,
  validateNetscapeCookies
} = require('../src/youtubeCookieService');

const valid = `# Netscape HTTP Cookie File\r\n.youtube.com\tTRUE\t/\tTRUE\t1893456000\tSID\tsecret\r\n#HttpOnly_.youtube.com\tTRUE\t/\tTRUE\t1893456000\tHSID\tsecret2\r\n`;

test('normalizes Netscape cookies and accepts HttpOnly entries', () => {
  const result = validateNetscapeCookies(valid);
  assert.equal(result.cookieCount, 2);
  assert.equal(result.youtubeRelated, true);
  assert.match(result.text, /\n/);
  assert.doesNotMatch(result.text, /\r/);
});

test('rejects cookie exports that are not Netscape/Mozilla format', () => {
  assert.throws(() => validateNetscapeCookies('youtube.com SID secret'), /formato Netscape\/Mozilla/);
});

test('strips UTF-8 BOM from cookie files', () => {
  assert.equal(normalizeCookieText(`\uFEFF${valid}`).startsWith('# Netscape'), true);
});
