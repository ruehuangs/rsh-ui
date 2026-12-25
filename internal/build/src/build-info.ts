import path from 'node:path'
import { PKG_NAME, rsOutput } from '@rsh-ui/build-utils'

import type { ModuleFormat } from 'rolldown'

export const modules = ['esm', 'cjs'] as const
export type Module = (typeof modules)[number]

export interface BuildInfo {
  format: ModuleFormat
  ext: 'mjs' | 'js'
  output: {
    /** e.g: `es` */
    name: string
    /** e.g: `dist/rsh-ui/es` */
    path: string
  }
  bundle: {
    /** e.g: `rsh-ui/es` */
    path: string
  }
}

export const buildConfig: Record<Module, BuildInfo> = {
  esm: {
    format: 'esm',
    ext: 'mjs',
    output: { name: 'es', path: path.resolve(rsOutput, 'es') },
    bundle: { path: `${PKG_NAME}/es` },
  },
  cjs: {
    format: 'cjs',
    ext: 'js',
    output: { name: 'lib', path: path.resolve(rsOutput, 'lib') },
    bundle: { path: `${PKG_NAME}/lib` },
  },
}

export const buildConfigEntries = Object.entries(buildConfig) as [
  Module,
  BuildInfo,
][]

export const target = 'es2018'
