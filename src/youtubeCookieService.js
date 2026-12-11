const fs = require('fs/promises');
const path = require('path');
const { CONFIG_PATH } = require('./config');

const MANAGED_COOKIE_PATH = path.join(path.dirname(CONFIG_PATH), 'cookies.txt');
const MAX_COOKIE_BYTES = 1024 * 1024;

function normalizeCookieText(value) {
  return String(value || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
}

function validateNetscapeCookies(value) {
  const text = normalizeCookieText(value);
  const sizeBytes = Buffer.byteLength(text, 'utf8');
  if (!text.trim()) throw Object.assign(new Error('O arquivo cookies.txt esta vazio.'), { statusCode: 400, code: 'COOKIE_EMPTY' });
  if (sizeBytes > MAX_COOKIE_BYTES) throw Object.assign(new Error('O arquivo cookies.txt e grande demais.'), { statusCode: 413, code: 'COOKIE_TOO_LARGE' });

  const lines = text.split('\n');
  const firstLine = String(lines[0] || '').trim();
  if (!/^# (?:Netscape HTTP|HTTP) Cookie File\b/i.test(firstLine)) {
    throw Object.assign(new Error('O arquivo precisa estar no formato Netscape/Mozilla de cookies.txt.'), { statusCode: 400, code: 'COOKIE_FORMAT_INVALID' });
  }

  let cookieCount = 0;
  const domains = new Set();
  for (const rawLine of lines.slice(1)) {
    const line = String(rawLine || '').trimEnd();
    if (!line.trim()) continue;
    if (line.startsWith('#') && !line.startsWith('#HttpOnly_')) continue;
    const parts = line.split('\t');
    if (parts.length < 7) continue;
    const domain = String(parts[0] || '').replace(/^#HttpOnly_/, '').trim();
    const name = String(parts[5] || '').trim();
    if (!domain || !name) continue;
    cookieCount += 1;
    domains.add(domain.replace(/^\./, '').toLowerCase());
  }
  if (!cookieCount) {
    throw Object.assign(new Error('Nenhum cookie valido foi encontrado no arquivo.'), { statusCode: 400, code: 'COOKIE_NO_ENTRIES' });
  }
  const youtubeRelated = [...domains].some((domain) => domain === 'youtube.com' || domain.endsWith('.youtube.com') || domain === 'google.com' || domain.endsWith('.google.com'));
  return {
    text: text.endsWith('\n') ? text : `${text}\n`,
    sizeBytes,
    cookieCount,
    domains: [...domains].slice(0, 20),
    youtubeRelated
  };
}

async function importManagedCookies(value) {
  const validated = validateNetscapeCookies(value);
  await fs.mkdir(path.dirname(MANAGED_COOKIE_PATH), { recursive: true });
  const tempPath = `${MANAGED_COOKIE_PATH}.tmp-${process.pid}-${Date.now()}`;
  await fs.writeFile(tempPath, validated.text, { encoding: 'utf8', mode: 0o600 });
  await fs.chmod(tempPath, 0o600).catch(() => {});
  await fs.rename(tempPath, MANAGED_COOKIE_PATH);
  await fs.chmod(MANAGED_COOKIE_PATH, 0o600).catch(() => {});
  return {
    path: MANAGED_COOKIE_PATH,
    sizeBytes: Buffer.byteLength(validated.text, 'utf8'),
    cookieCount: validated.cookieCount,
    domains: validated.domains,
    youtubeRelated: validated.youtubeRelated
  };
}

async function inspectCookiePath(cookiePath) {
  const target = String(cookiePath || '').trim();
  if (!target) return { configured: false, exists: false, readable: false, path: '' };
  try {
    const stats = await fs.stat(target);
    await fs.access(target);
    return {
      configured: true,
      exists: true,
      readable: true,
      path: target,
      sizeBytes: stats.size,
      modifiedAt: stats.mtime.toISOString(),
      managed: path.resolve(target) === path.resolve(MANAGED_COOKIE_PATH)
    };
  } catch (error) {
    return {
      configured: true,
      exists: false,
      readable: false,
      path: target,
      error: error.code === 'ENOENT' ? 'O arquivo configurado nao existe.' : error.message,
      managed: path.resolve(target) === path.resolve(MANAGED_COOKIE_PATH)
    };
  }
}

async function removeManagedCookies() {
  await fs.rm(MANAGED_COOKIE_PATH, { force: true });
  return { path: MANAGED_COOKIE_PATH };
}

module.exports = {
  MANAGED_COOKIE_PATH,
  normalizeCookieText,
  validateNetscapeCookies,
  importManagedCookies,
  inspectCookiePath,
  removeManagedCookies
};
