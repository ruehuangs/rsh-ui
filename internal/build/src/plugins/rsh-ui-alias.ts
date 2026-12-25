import { PKG_NAME, PKG_PREFIX } from '@rsh-ui/build-utils'

import type { Plugin } from 'rolldown'

/** @rsh-ui/theme-chalk/xxx -> rsh-ui/theme-chalk/xxx，作为外部依赖保留 */
export function RshUIAlias(): Plugin {
  const themeChalk = 'theme-chalk'
  const sourceThemeChalk = `${PKG_PREFIX}/${themeChalk}`
  const bundleThemeChalk = `${PKG_NAME}/${themeChalk}`

  return {
    name: 'rsh-ui-alias-plugin',
    resolveId: {
      filter: { id: /^@rsh-ui\/theme-chalk/ },
      handler(id) {
        return {
          id: id.replaceAll(sourceThemeChalk, bundleThemeChalk),
          external: 'absolute',
        }
      },
    },
  }
}
