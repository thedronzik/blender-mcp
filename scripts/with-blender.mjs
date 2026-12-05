#!/usr/bin/env node
// MCP stdio entry point for Blender.
//
// If something already listens on BLENDER_HOST:BLENDER_PORT (an open GUI
// Blender, or a background one from an earlier session) it is reused. Otherwise
// a windowless `blender -b` is started with scripts/background-blender.py, and
// that process stays alive for later sessions — it never shows up in the
// taskbar and is never restarted per prompt.
//
//   BLENDER_MCP_EPHEMERAL=1   kill the Blender this script started on exit
//   BLENDER_EXE=<path>        Blender executable (defaults below)
//   BLENDER_MCP_EXE=<path>    mcp-for-blender stdio server
//   BLENDER_MCP_WAIT_MS=25000 how long to wait for the socket
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { connect } from 'node:net'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const HOST = process.env.BLENDER_HOST || '127.0.0.1'
const PORT = Number(process.env.BLENDER_PORT || 9876)
const EPHEMERAL = process.env.BLENDER_MCP_EPHEMERAL === '1' || process.argv.includes('--ephemeral')
const WAIT_MS = Number(process.env.BLENDER_MCP_WAIT_MS || 25000)
const LAUNCHER = join(here, 'background-blender.py')

const BLENDER = process.env.BLENDER_EXE || 'D:\\Program Files\\Blender 5.3\\blender.exe'
const SERVER = process.env.BLENDER_MCP_EXE
  || join(process.env.LOCALAPPDATA || '', 'Programs', 'Python', 'Python314', 'Scripts', 'blender-mcp.exe')

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function probe(timeout = 400) {
  return new Promise((resolve) => {
    const socket = connect({ host: HOST, port: PORT })
    const settle = (value) => { socket.destroy(); resolve(value) }
    socket.setTimeout(timeout, () => settle(false))
    socket.once('connect', () => settle(true))
    socket.once('error', () => settle(false))
  })
}

async function ensureBlender() {
  if (await probe()) return null
  if (!existsSync(BLENDER)) throw new Error(`Blender not found: ${BLENDER} (set BLENDER_EXE)`)
  if (!existsSync(LAUNCHER)) throw new Error(`launcher not found: ${LAUNCHER}`)

  const child = spawn(
    BLENDER,
    ['-b', '--factory-startup', '--python', LAUNCHER, '--', String(PORT)],
    { stdio: 'ignore', detached: true, windowsHide: true },
  )
  child.unref()

  const deadline = Date.now() + WAIT_MS
  while (Date.now() < deadline) {
    if (await probe()) return child
    await sleep(400)
  }
  try { child.kill() } catch {}
  throw new Error(`background Blender did not open ${HOST}:${PORT} within ${WAIT_MS} ms`)
}

async function main() {
  let started = null
  try {
    started = await ensureBlender()
  } catch (error) {
    console.error(`blender-mcp: ${error.message}`)
    process.exit(1)
  }
  if (!existsSync(SERVER)) {
    console.error(`blender-mcp: stdio server not found: ${SERVER} (set BLENDER_MCP_EXE)`)
    process.exit(1)
  }

  const server = spawn(SERVER, [], { stdio: 'inherit', windowsHide: true, env: process.env })
  const stop = () => {
    if (started && EPHEMERAL) { try { started.kill() } catch {} }
    try { server.kill() } catch {}
  }
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, stop)
  server.on('exit', (code) => {
    if (started && EPHEMERAL) { try { started.kill() } catch {} }
    process.exit(code ?? 0)
  })
}

main()
