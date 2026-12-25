import path from 'node:path'
import { copyFile, cp, mkdir, rm } from 'node:fs/promises'
import {
  buildOutput,
  execCommand,
  projRoot,
  rsOutput,
  rsPackage,
  run,
} from '@rsh-ui/build-utils'
import {
  buildConfig,
  buildFullBundle,
  buildModules,
  generateTypesDefinitions,
} from './src'

import type { Module } from './src'

const copyFiles = () =>
  Promise.all([
    copyFile(rsPackage, path.join(rsOutput, 'package.json')),
    copyFile(
      path.resolve(projRoot, 'packages/rsh-ui/README.md'),
      path.resolve(rsOutput, 'README.md')
    ),
    copyFile(
      path.resolve(projRoot, 'typings/global.d.ts'),
      path.resolve(rsOutput, 'global.d.ts')
    ),
    copyFile(
      path.resolve(projRoot, 'LICENSE'),
      path.resolve(rsOutput, 'LICENSE')
    ),
  ])

const copyTypesDefinitions = () => {
  const src = path.resolve(buildOutput, 'types')
  const copyTypes = (module: Module) =>
    execCommand(
      () => cp(src, buildConfig[module].output.path, { recursive: true }),
      `copyTypes:${module}`
    )
  return Promise.all([copyTypes('esm'), copyTypes('cjs')])
}

const buildStyle = async () => {
  await run('pnpm run -C packages/theme-chalk build')
  await mkdir(path.resolve(rsOutput, 'dist'), { recursive: true })
  await copyFile(
    path.resolve(rsOutput, 'theme-chalk/index.css'),
    path.resolve(rsOutput, 'dist/index.css')
  )
}

async function build() {
  await rm(buildOutput, { recursive: true, force: true })
  await mkdir(rsOutput, { recursive: true })

  await Promise.all([
    execCommand(generateTypesDefinitions),
    execCommand(buildModules),
    execCommand(buildFullBundle),
    execCommand(buildStyle),
    execCommand(copyFiles),
  ])
  await execCommand(copyTypesDefinitions)
  await rm(path.resolve(buildOutput, 'types'), { recursive: true })
}

await execCommand(build)
