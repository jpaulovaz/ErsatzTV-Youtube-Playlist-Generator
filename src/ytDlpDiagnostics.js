const fs = require('fs');
const { runCommand } = require('./processUtils');
const { getConfiguredRuntimeName, getYtDlpJsRuntimeArg, getEjsRemoteComponents } = require('./ytDlpUtils');

function runtimeCommand(config) {
  const downloads = config && config.downloads || {};
  const name = getConfiguredRuntimeName(config);
  if (!name) return { name: '', command: '', configuredPath: '' };
  const configuredPath = String(downloads.jsRuntimePath || '').trim();
  const command = configuredPath && fs.existsSync(configuredPath) ? configuredPath : name;
  return { name, command, configuredPath };
}

async function diagnoseYtDlpEnvironment(config) {
  const ytDlpPath = String(config?.paths?.ytDlpPath || 'yt-dlp').trim() || 'yt-dlp';
  const ytResult = await runCommand(ytDlpPath, ['--version'], { timeoutMs: 15000 }).catch((error) => ({ code: null, stderr: error.message, stdout: '' }));
  const runtime = runtimeCommand(config);
  let runtimeResult = null;
  if (runtime.command) {
    runtimeResult = await runCommand(runtime.command, ['--version'], { timeoutMs: 15000 }).catch((error) => ({ code: null, stderr: error.message, stdout: '' }));
  }
  const ytDlpOk = ytResult.code === 0 && Boolean(String(ytResult.stdout || '').trim());
  const runtimeOk = Boolean(runtime.command && runtimeResult && runtimeResult.code === 0);
  const components = getEjsRemoteComponents(config);
  const ok = ytDlpOk && runtimeOk && components.length > 0;
  return {
    ok,
    ytDlp: {
      ok: ytDlpOk,
      path: ytDlpPath,
      version: String(ytResult.stdout || '').trim().split(/\r?\n/)[0] || '',
      error: ytDlpOk ? null : String(ytResult.stderr || '').trim().slice(-800) || 'yt-dlp indisponivel.'
    },
    runtime: {
      ok: runtimeOk,
      name: runtime.name,
      configuredPath: runtime.configuredPath,
      effectiveArg: getYtDlpJsRuntimeArg(config),
      version: runtimeOk ? String(runtimeResult.stdout || '').trim().split(/\r?\n/)[0] : '',
      error: runtimeOk ? null : (runtime.name ? String(runtimeResult?.stderr || '').trim().slice(-800) || `${runtime.name} nao foi encontrado.` : 'Runtime JavaScript desativado.')
    },
    ejs: {
      ok: components.length > 0,
      components
    }
  };
}

module.exports = { diagnoseYtDlpEnvironment };
