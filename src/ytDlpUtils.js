const fs = require('fs');
const path = require('path');

function sanitizeJsRuntimeName(value) {
  return String(value || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
}

function getConfiguredRuntimeName(config) {
  const downloads = config && config.downloads || {};
  const mode = String(downloads.jsRuntimeMode || 'disabled').trim();
  if (!mode || mode === 'disabled') return '';
  return mode === 'custom'
    ? sanitizeJsRuntimeName(downloads.jsRuntimeCustomName)
    : sanitizeJsRuntimeName(mode);
}

function getYtDlpJsRuntimeArg(config) {
  const downloads = config && config.downloads || {};
  const runtimeName = getConfiguredRuntimeName(config);
  if (!runtimeName) return '';

  const runtimePath = String(downloads.jsRuntimePath || '').trim();
  if (!runtimePath) return runtimeName;

  // Older releases wrote hard-coded default paths such as /usr/local/bin/deno.
  // If that path does not exist, do not force yt-dlp to use a dead location:
  // supported runtimes can be resolved from PATH instead.
  if (!fs.existsSync(runtimePath) && ['deno', 'node'].includes(runtimeName)) {
    return runtimeName;
  }
  return `${runtimeName}:${runtimePath}`;
}

function getEffectiveCookiesPath(config, source) {
  return String((source && source.cookiesPath) || (config && config.paths && config.paths.cookiesPath) || '').trim();
}

function getEjsRemoteComponents(config) {
  const downloads = config && config.downloads || {};
  const configured = String(downloads.ejsComponents || '').trim();
  if (!configured || configured === 'none') return [];

  const runtimeName = getConfiguredRuntimeName(config);
  const result = [];
  const add = (value) => {
    if (value && !result.includes(value)) result.push(value);
  };

  // Honor the configured source first. With Deno/Bun, allow the second official
  // source as a fallback. yt-dlp accepts --remote-components more than once.
  if (configured === 'ejs:npm' && !['deno', 'bun'].includes(runtimeName)) {
    add('ejs:github');
  } else {
    add(configured);
  }
  if (['deno', 'bun'].includes(runtimeName)) {
    add(configured === 'ejs:npm' ? 'ejs:github' : 'ejs:npm');
  }
  return result;
}

function buildYtDlpCommonArgs(config, source = {}) {
  const downloads = config && config.downloads || {};
  const paths = config && config.paths || {};
  const args = [];
  const cookiesPath = getEffectiveCookiesPath(config, source);
  const runtimeArg = getYtDlpJsRuntimeArg(config);

  if (runtimeArg) args.push('--js-runtimes', runtimeArg);
  if (runtimeArg) {
    for (const component of getEjsRemoteComponents(config)) {
      args.push('--remote-components', component);
    }
  }
  if (cookiesPath) args.push('--cookies', cookiesPath);
  if (downloads.userAgent) args.push('--add-header', `User-Agent: ${downloads.userAgent}`);
  if (paths.ffmpegPath) args.push('--ffmpeg-location', path.dirname(paths.ffmpegPath));
  args.push('--no-color');
  return args;
}

function classifyYtDlpEnvironmentError(output) {
  const text = String(output || '');
  if (/signature solving failed|n challenge solving failed|supported JavaScript runtime|challenge solver script distribution|only images are available/i.test(text)) {
    return {
      code: 'YTDLP_EJS_UNAVAILABLE',
      message: 'O yt-dlp nao conseguiu resolver o desafio JavaScript do YouTube. Verifique a versao do yt-dlp, o runtime Deno/Node e os componentes EJS.'
    };
  }
  return null;
}

module.exports = {
  sanitizeJsRuntimeName,
  getConfiguredRuntimeName,
  getYtDlpJsRuntimeArg,
  getEffectiveCookiesPath,
  getEjsRemoteComponents,
  buildYtDlpCommonArgs,
  classifyYtDlpEnvironmentError
};
