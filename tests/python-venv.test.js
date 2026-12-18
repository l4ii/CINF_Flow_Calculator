const assert = require('node:assert/strict')
const test = require('node:test')

const { venvNeedsRebuild, windowsVenvCommands } = require('../scripts/python-venv')

const storeCfg = [
  'home = C:\\Users\\x\\AppData\\Local\\Microsoft\\WindowsApps\\PythonSoftwareFoundation.Python.3.11_qbz5n2kfra8p0',
  'include-system-site-packages = false',
  'version = 3.11.9',
  'executable = C:\\Users\\x\\AppData\\Local\\Microsoft\\WindowsApps\\PythonSoftwareFoundation.Python.3.11_qbz5n2kfra8p0\\python.exe',
].join('\n')

test('rebuilds when the venv base interpreter from pyvenv.cfg is missing', () => {
  assert.equal(
    venvNeedsRebuild({
      venvPythonExists: true,
      cfgText: storeCfg,
      baseExists: () => false,
    }),
    true
  )
})

test('keeps a venv whose base interpreter still exists', () => {
  const base = 'C:\\Python311\\python.exe'
  const cfg = `home = C:\\Python311\nexecutable = ${base}\nversion = 3.11.9\n`
  assert.equal(
    venvNeedsRebuild({
      venvPythonExists: true,
      cfgText: cfg,
      baseExists: (candidate) => candidate === base,
    }),
    false
  )
})

test('resolves a home-only pyvenv.cfg to python.exe on Windows', () => {
  const cfg = 'home = C:\\Python311\nversion = 3.11.9\n'
  assert.equal(
    venvNeedsRebuild({
      venvPythonExists: true,
      cfgText: cfg,
      baseExists: (candidate) => candidate === 'C:\\Python311\\python.exe',
    }),
    false
  )
})

test('windows venv commands stay on Python 3.10-3.12 and skip 3.14', () => {
  assert.deepEqual(windowsVenvCommands('D:\\proj\\build_env', { plainPythonVersion: [3, 14] }), [
    'py -3.11 -m venv "D:\\proj\\build_env"',
    'py -3.12 -m venv "D:\\proj\\build_env"',
    'py -3.10 -m venv "D:\\proj\\build_env"',
  ])
})

test('windows venv commands append plain python when it is 3.10-3.12', () => {
  const cmds = windowsVenvCommands('D:\\proj\\build_env', { plainPythonVersion: [3, 12] })
  assert.equal(cmds.at(-1), 'python -m venv "D:\\proj\\build_env"')
})
