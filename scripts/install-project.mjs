#!/usr/bin/env node
// Подключает Blender MCP только к одному проекту: <cwd>/.dsh/mcp.json.
// Остальные серверы в файле сохраняются.
//
//   node scripts/install-project.mjs                 # текущий каталог
//   node scripts/install-project.mjs --cwd D:\REPOS\GOS\alabuga-3d
//   node scripts/install-project.mjs --exe "C:\...\blender-mcp.exe" --port 9876
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

const argv = process.argv.slice(2)
const arg = (name, fallback) => {
  const i = argv.indexOf('--' + name)
  return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback
}

const cwd = resolve(arg('cwd', process.cwd()))
const exe = arg('exe', join(process.env.LOCALAPPDATA ?? '', 'Programs', 'Python', 'Python314', 'Scripts', 'blender-mcp.exe'))
const host = arg('host', '127.0.0.1')
const port = arg('port', '9876')
const configPath = join(cwd, '.dsh', 'mcp.json')

if (!existsSync(exe)) {
  console.error('blender-mcp.exe не найден: ' + exe)
  console.error('Установи сервер: uvx mcp-for-blender --help  (или pip install mcp-for-blender)')
  console.error('Или укажи путь: --exe <путь к blender-mcp.exe>')
  process.exit(1)
}

const exists = existsSync(configPath)
const doc = exists ? JSON.parse(readFileSync(configPath, 'utf8')) : {}
doc.mcpServers = { ...(doc.mcpServers ?? {}) }
doc.mcpServers.blender = {
  command: exe,
  args: [],
  env: { BLENDER_HOST: host, BLENDER_PORT: String(port) },
  toolCallTimeoutMs: 120000
}

mkdirSync(dirname(configPath), { recursive: true })
writeFileSync(configPath, JSON.stringify(doc, null, 2) + '\n')
console.log((exists ? 'обновлён' : 'создан') + ': ' + configPath)
console.log('серверы: ' + Object.keys(doc.mcpServers).join(', '))
