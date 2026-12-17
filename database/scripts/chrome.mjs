// Minimal Chrome DevTools Protocol helper used to render the ERD and print the documentation
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const DEFAULT_CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export async function openBrowser({ port = 9400 } = {}) {
  const profile = mkdtempSync(join(tmpdir(), 'erd-chrome-'))
  const chrome = spawn(process.env.CHROME_PATH ?? DEFAULT_CHROME, [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`,
    'about:blank',
  ])

  let target
  for (let i = 0; i < 75 && !target; i++) {
    await sleep(200)
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json()
      target = list.find((item) => item.type === 'page')
    } catch {
      // Chrome is still starting
    }
  }
  if (!target) throw new Error('Chrome did not start. Set CHROME_PATH to your Chrome executable.')

  const ws = new WebSocket(target.webSocketDebuggerUrl)
  await new Promise((resolve) => (ws.onopen = resolve))

  let id = 0
  const pending = new Map()
  const consoleErrors = []
  ws.onmessage = (event) => {
    const message = JSON.parse(event.data)
    if (message.id && pending.has(message.id)) {
      const { resolve, reject } = pending.get(message.id)
      pending.delete(message.id)
      if (message.error) reject(new Error(message.error.message))
      else resolve(message.result)
    }
    if (message.method === 'Runtime.exceptionThrown') {
      consoleErrors.push(message.params.exceptionDetails.exception?.description)
    }
  }

  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const messageId = ++id
      pending.set(messageId, { resolve, reject })
      ws.send(JSON.stringify({ id: messageId, method, params }))
    })

  await send('Runtime.enable')
  await send('Page.enable')

  const evaluate = async (expression) => {
    const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? 'evaluate failed')
    return result.result.value
  }

  const waitFor = async (expression, timeoutMs = 30000) => {
    const end = Date.now() + timeoutMs
    while (Date.now() < end) {
      if (await evaluate(expression)) return
      await sleep(200)
    }
    throw new Error(`Timed out waiting for: ${expression}`)
  }

  const close = () => {
    ws.close()
    chrome.kill()
    setTimeout(() => {
      try {
        rmSync(profile, { recursive: true, force: true })
      } catch {
        // Chrome may still hold the profile for a moment
      }
    }, 500)
  }

  return { send, evaluate, waitFor, close, consoleErrors }
}
