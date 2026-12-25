import path from 'node:path'
import { glob } from 'tinyglobby'
import { build } from 'rolldown'
import { dts } from 'rolldown-plugin-dts'
import {
  buildOutput,
  excludeFiles,
  getPackageDependencies,
  pkgRoot,
  projRoot,
  rsPackage,
  rsRoot,
} from '@rsh-ui/build-utils'
import { target } from '../build-info'

const tsconfig = path.resolve(projRoot, 'tsconfig.web.json')
const { dependencies, peerDependencies } = getPackageDependencies(rsPackage)
const external = [/^@vue/, /^vue/, ...dependencies, ...peerDependencies]

/** 输出到 dist/types，之后拷贝进 es/ 与 lib/ */
export async function generateTypesDefinitions() {
  const input = excludeFiles(
    await glob(['**/*.{ts,vue}', '!**/style/*.ts'], {
      cwd: pkgRoot,
      absolute: true,
      onlyFiles: true,
    })
  )

  return build({
    input,
    external,
    tsconfig,
    transform: { target },
    plugins: dts({
      tsconfig,
      dtsOnly: true,
      tsc: { vue: true },
      compilerOptions: {
        emitDeclarationOnly: true,
        declaration: true,
      },
    }),
    output: {
      preserveModules: true,
      preserveModulesRoot: rsRoot,
      dir: path.resolve(buildOutput, 'types'),
    },
  })
}
