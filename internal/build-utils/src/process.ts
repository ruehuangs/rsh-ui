import { spawn } from 'node:child_process'
import { projRoot } from './paths'

export const run = (command: string, cwd = projRoot) =>
  new Promise<void>((resolve, reject) => {
    const app = spawn(command, { cwd, stdio: 'inherit', shell: true })
    app.on('close', (code) => {
      if (code === 0) resolve()
      else reject(new Error(`Command failed: ${command} (exit ${code})`))
    })
  })

/** 计时 + 日志包装 */
export const execCommand = async <T>(
  fn: () => Promise<T> | T,
  name = fn.name || 'task'
): Promise<T> => {
  const start = Date.now()
  console.log(`▶ ${name}`)
  try {
    const result = await fn()
    console.log(`✔ ${name} (${Date.now() - start}ms)`)
    return result
  } catch (error) {
    console.error(`✖ ${name}`)
    throw error
  }
}
