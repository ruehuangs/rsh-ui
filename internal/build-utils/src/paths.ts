import { resolve } from 'node:path'

export const projRoot = resolve(import.meta.dirname, '..', '..', '..')
export const pkgRoot = resolve(projRoot, 'packages')
export const compRoot = resolve(pkgRoot, 'components')
export const themeRoot = resolve(pkgRoot, 'theme-chalk')
export const rsRoot = resolve(pkgRoot, 'rsh-ui')
export const buildRoot = resolve(projRoot, 'internal', 'build')

/** `/dist` */
export const buildOutput = resolve(projRoot, 'dist')
/** `/dist/rsh-ui` */
export const rsOutput = resolve(buildOutput, 'rsh-ui')

export const projPackage = resolve(projRoot, 'package.json')
export const rsPackage = resolve(rsRoot, 'package.json')
