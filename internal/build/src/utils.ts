import { getPackageDependencies, rsPackage } from '@rsh-ui/build-utils'

import type { OutputOptions, RolldownBuild } from 'rolldown'

/** full=true（UMD 全量包）只外置 peerDeps；否则 deps 也外置 */
export const generateExternal = (options: { full: boolean }) => {
  const { dependencies, peerDependencies } = getPackageDependencies(rsPackage)

  return (id: string) => {
    const packages: string[] = [...peerDependencies]
    if (!options.full) {
      packages.push('@vue', ...dependencies)
    }
    return [...new Set(packages)].some(
      (pkg) => id === pkg || id.startsWith(`${pkg}/`)
    )
  }
}

export async function writeBundles(
  bundle: RolldownBuild,
  options: OutputOptions[]
) {
  try {
    return await Promise.all(options.map((option) => bundle.write(option)))
  } finally {
    await bundle.close()
  }
}

export const formatBundleFilename = (
  name: string,
  minify: boolean,
  ext: string
) => `${name}${minify ? '.min' : ''}.${ext}`
