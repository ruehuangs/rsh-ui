import installer from './defaults'

export * from '@rsh-ui/components'
export * from '@rsh-ui/constants'
export * from '@rsh-ui/directives'
export * from '@rsh-ui/hooks'
export * from './make-installer'

export const install = installer.install
export const version = installer.version
export default installer
