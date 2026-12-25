import path from 'node:path'
import vue from '@vitejs/plugin-vue'
import { glob } from 'tinyglobby'
import { rolldown } from 'rolldown'
import { excludeFiles, execCommand, pkgRoot, rsRoot } from '@rsh-ui/build-utils'
import { generateExternal, writeBundles } from '../utils'
import { RshUIAlias } from '../plugins/rsh-ui-alias'
import { buildConfigEntries } from '../build-info'

import type { OutputOptions, Plugin } from 'rolldown'

const plugins = [RshUIAlias(), vue() as Plugin]

/** 按文件输出 es/ 与 lib/，支持按需引入 */
async function buildModulesComponents() {
  const input = excludeFiles(
    await glob(['**/*.{ts,vue}', '!**/style/(index|css).ts'], {
      cwd: pkgRoot,
      absolute: true,
      onlyFiles: true,
    })
  )
  const bundle = await rolldown({
    input,
    plugins,
    external: generateExternal({ full: false }),
    treeshake: { moduleSideEffects: false },
  })

  await writeBundles(
    bundle,
    buildConfigEntries.map(([module, config]): OutputOptions => ({
      format: config.format,
      dir: config.output.path,
      exports: module === 'cjs' ? 'named' : undefined,
      preserveModules: true,
      preserveModulesRoot: rsRoot,
      sourcemap: true,
      entryFileNames: `[name].${config.ext}`,
    }))
  )
}

/** components/xxx/style/{index,css}.ts */
async function buildModulesStyles() {
  const input = excludeFiles(
    await glob('**/style/(index|css).ts', {
      cwd: pkgRoot,
      absolute: true,
      onlyFiles: true,
    })
  )
  const bundle = await rolldown({
    input,
    plugins,
    treeshake: false,
  })

  await writeBundles(
    bundle,
    buildConfigEntries.map(([module, config]): OutputOptions => ({
      format: config.format,
      dir: path.resolve(config.output.path, 'components'),
      exports: module === 'cjs' ? 'named' : undefined,
      preserveModules: true,
      preserveModulesRoot: rsRoot,
      sourcemap: true,
      entryFileNames: `[name].${config.ext}`,
    }))
  )
}

export const buildModules = () =>
  Promise.all([
    execCommand(buildModulesComponents),
    execCommand(buildModulesStyles),
  ])
