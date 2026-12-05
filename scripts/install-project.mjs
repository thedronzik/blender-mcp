#!/usr/bin/env node
// Подключает Blender MCP только к одному проекту: <cwd>/.dsh/mcp.json.
// Остальные серверы в файле сохраняются.
//
//   node scripts/install-project.mjs                  # фон: blender -b поднимается сам
//   node scripts/install-project.mjs --mode gui       # только открытый GUI Blender
//   node scripts/install-project.mjs --cwd D:\REPOS\GOS\alabuga-3d
//   node scripts/install-project.mjs --exe "C:\...\blender-mcp.exe" --port 9876
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const argv = process.argv.slice(2)
const arg = (name, fallback) => {
  const i = argv.indexOf('--' + name)
  return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback
}

const here = dirname(fileURLToPath(import.meta.url))
const cwd = resolve(arg('cwd', process.cwd()))
const mode = arg('mode', 'background')
const exe = arg('exe', join(process.env.LOCALAPPDATA ?? '', 'Programs', 'Python', 'Python314', 'Scripts', 'blender-mcp.exe'))
const host = arg('host', '127.0.0.1')
const port = arg('port', '9876')
const wrapper = arg('wrapper', join(here, 'with-blender.mjs'))
const configPath = join(cwd, '.dsh', 'mcp.json')

if (!existsSync(exe)) {
  console.error('blender-mcp.exe не найден: ' + exe)
  console.error('Установи сервер: uvx mcp-for-blender --help  (или pip install mcp-for-blender)')
  console.error('Или укажи путь: --exe <путь к blender-mcp.exe>')
  process.exit(1)
}
if (mode === 'background' && !existsSync(wrapper)) {
  console.error('не найден обёрточный скрипт: ' + wrapper)
  process.exit(1)
}

const entry = mode === 'gui'
  ? { command: exe, args: [] }
  : { command: process.execPath, args: [wrapper] }

const servers = existsSync(configPath)
  ? JSON.parse(readFileSync(configPath, 'utf8'))
  : {}

servers.mcpServers = { ...(servers.mcpServers ?? {}) }
servers.mcpServers.blender = {
  ...entry,
  env: {
    BLENDER_HOST: host,
    BLENDER_PORT: String(port),
    BLENDER_MCP_EXE: exe,
  },
  toolCallTimeoutMs: 120000,
}

mkdirSync(dirname(configPath), { recursive: true })
writeFileSync(configPath, JSON.stringify(servers, null, 2) + '\n')
console.log(`${existsSync(configPath) ? 'обновлён' : 'создан'}: ${configPath} (mode: ${mode})`)
console.log('серверы: ' + Object.keys(servers.mcpServers).join(', '))
