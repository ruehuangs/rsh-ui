import { readFileSync } from 'node:fs'
import { projRoot } from './paths'

export const getPackageManifest = (pkgPath: string) =>
  JSON.parse(readFileSync(pkgPath, 'utf-8')) as Record<string, any>

export const getPackageDependencies = (pkgPath: string) => {
  const manifest = getPackageManifest(pkgPath)
  const { dependencies = {}, peerDependencies = {} } = manifest
  return {
    dependencies: Object.keys(dependencies) as string[],
    peerDependencies: Object.keys(peerDependencies) as string[],
  }
}

/** 构建产物不包含：测试、theme-chalk 构建脚本、依赖、产物 */
export const excludeFiles = (files: string[]) => {
  const excludes = [
    'node_modules',
    '__tests__',
    '/theme-chalk/',
    '/dist/',
    'buildfile',
  ]
  return files.filter((path) => {
    const position = path.startsWith(projRoot) ? projRoot.length : 0
    return !excludes.some((exclude) => path.includes(exclude, position))
  })
}
