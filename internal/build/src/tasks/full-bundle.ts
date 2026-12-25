import path from 'node:path'
import { rolldown } from 'rolldown'
import { replacePlugin } from 'rolldown/plugins'
import vue from '@vitejs/plugin-vue'
import {
  PKG_BRAND_NAME,
  PKG_CAMELCASE_NAME,
  execCommand,
  getPackageManifest,
  rsOutput,
  rsPackage,
  rsRoot,
} from '@rsh-ui/build-utils'
import { RshUIAlias } from '../plugins/rsh-ui-alias'
import { formatBundleFilename, generateExternal, writeBundles } from '../utils'

import type { Plugin } from 'rolldown'

const { version } = getPackageManifest(rsPackage)
const banner = `/*! ${PKG_BRAND_NAME} v${version} */\n`

/** dist/index.full(.min).js|mjs，CDN 直接引用 */
async function buildFullEntry(minify: boolean) {
  const bundle = await rolldown({
    input: path.resolve(rsRoot, 'index.ts'),
    plugins: [
      RshUIAlias(),
      vue() as Plugin,
      replacePlugin({ 'process.env.NODE_ENV': '"production"' }),
    ],
    external: generateExternal({ full: true }),
    treeshake: true,
  })

  await writeBundles(bundle, [
    {
      format: 'umd',
      file: path.resolve(
        rsOutput,
        'dist',
        formatBundleFilename('index.full', minify, 'js')
      ),
      exports: 'named',
      name: PKG_CAMELCASE_NAME,
      globals: { vue: 'Vue' },
      sourcemap: minify,
      banner,
      minify,
    },
    {
      format: 'esm',
      file: path.resolve(
        rsOutput,
        'dist',
        formatBundleFilename('index.full', minify, 'mjs')
      ),
      sourcemap: minify,
      banner,
      minify,
    },
  ])
}

export const buildFullBundle = () =>
  Promise.all([
    execCommand(() => buildFullEntry(true), 'buildFullMinified'),
    execCommand(() => buildFullEntry(false), 'buildFull'),
  ])
