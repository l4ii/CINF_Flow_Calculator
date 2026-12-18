const path = require('path')

function readPyvenvValue(cfgText, key) {
  const match = String(cfgText || '').match(new RegExp(`^${key}\\s*=\\s*(.*)$`, 'm'))
  if (!match) return ''
  return match[1].trim().replace(/^["']|["']$/g, '')
}

function baseInterpreterFromCfg(cfgText, platform = 'win32') {
  const executable = readPyvenvValue(cfgText, 'executable')
  if (executable) return executable
  const home = readPyvenvValue(cfgText, 'home')
  if (!home) return ''
  const pathApi = platform === 'win32' ? path.win32 : path.posix
  if (platform === 'win32') return pathApi.join(home, 'python.exe')
  return pathApi.join(home, 'bin', 'python3')
}

function venvNeedsRebuild({ venvPythonExists, cfgText, baseExists, platform = 'win32' }) {
  if (!venvPythonExists) return true
  if (!cfgText || !String(cfgText).trim()) return true
  const base = baseInterpreterFromCfg(cfgText, platform)
  if (!base) return true
  return !baseExists(base)
}

function plainPythonSupported(version) {
  if (!Array.isArray(version) || version.length < 2) return false
  const [major, minor] = version
  return major === 3 && minor >= 10 && minor <= 12
}

function windowsVenvCommands(buildEnvDir, { plainPythonVersion } = {}) {
  const cmds = ['py -3.11', 'py -3.12', 'py -3.10'].map(
    (launcher) => `${launcher} -m venv "${buildEnvDir}"`
  )
  if (plainPythonSupported(plainPythonVersion)) {
    cmds.push(`python -m venv "${buildEnvDir}"`)
  }
  return cmds
}

module.exports = {
  readPyvenvValue,
  baseInterpreterFromCfg,
  venvNeedsRebuild,
  plainPythonSupported,
  windowsVenvCommands,
}
