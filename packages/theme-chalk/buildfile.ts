import path from 'node:path'
import { copyFile, mkdir, writeFile } from 'node:fs/promises'
import { transform } from 'lightningcss'
import { glob } from 'tinyglobby'
import { compileAsync } from 'sass-embedded'
import { rsOutput } from '@rsh-ui/build-utils'

const root = import.meta.dirname
const distFolder = path.resolve(root, 'dist')
const distBundle = path.resolve(rsOutput, 'theme-chalk')

/** index / base 不加前缀，其余输出为 rsh-xxx.css */
const noPrefixFile = /^(index|base|var)$/

function compress(filename: string, css: string) {
  return transform({
    filename,
    code: Buffer.from(css),
    minify: true,
    targets: {
      chrome: 85 << 16,
      firefox: 79 << 16,
      safari: (14 << 16) | (1 << 8),
      edge: 85 << 16,
    },
  }).code
}

async function buildThemeChalk() {
  await mkdir(distFolder, { recursive: true })
  const files = await glob('src/*.scss', { cwd: root, absolute: true })

  await Promise.all(
    files.map(async (file) => {
      const name = path.basename(file, '.scss')
      const { css } = await compileAsync(file)
      const out = noPrefixFile.test(name) ? `${name}.css` : `rsh-${name}.css`
      await writeFile(path.join(distFolder, out), compress(out, css))
      console.log(`✔ ${out}`)
    })
  )
}

/** dist -> dist/rsh-ui/theme-chalk；src 一并拷贝供 scss 按需引入 */
async function copyToBundle() {
  const files = await glob(['dist/**/*', 'src/**/*'], { cwd: root })
  await Promise.all(
    files.map(async (file) => {
      const rel = file.startsWith('dist/') ? path.relative('dist', file) : file
      const dest = path.resolve(distBundle, rel)
      await mkdir(path.dirname(dest), { recursive: true })
      await copyFile(path.resolve(root, file), dest)
    })
  )
}

await buildThemeChalk()
await copyToBundle()
