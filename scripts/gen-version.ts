import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const pkgPath = path.resolve(root, 'packages/rsh-ui/package.json')
const outPath = path.resolve(root, 'packages/rsh-ui/version.ts')

const { version } = JSON.parse(await readFile(pkgPath, 'utf-8'))
await writeFile(outPath, `export const version = '${version}'\n`)
console.log(`version.ts -> ${version}`)
