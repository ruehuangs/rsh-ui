#!/usr/bin/env bash
# 生成组件骨架：pnpm gen my-comp
set -e

NAME=$1
if [[ -z "$NAME" ]]; then
  echo "Usage: pnpm gen <component-name>  (kebab-case, e.g. input-number)"
  exit 1
fi

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DIR="$ROOT/packages/components/$NAME"
if [[ -d "$DIR" ]]; then
  echo "$DIR already exists"
  exit 1
fi

# kebab-case -> PascalCase / camelCase
PASCAL=$(echo "$NAME" | awk -F- '{for(i=1;i<=NF;i++){printf toupper(substr($i,1,1)) substr($i,2)}}')
CAMEL="$(echo "${PASCAL:0:1}" | tr '[:upper:]' '[:lower:]')${PASCAL:1}"

mkdir -p "$DIR/src" "$DIR/style" "$DIR/__tests__"

cat > "$DIR/index.ts" <<EOT
import { withInstall } from '@rsh-ui/utils'
import $PASCAL from './src/$NAME.vue'

import type { SFCWithInstall } from '@rsh-ui/utils'

export const Rsh$PASCAL: SFCWithInstall<typeof $PASCAL> = withInstall($PASCAL)
export default Rsh$PASCAL

export * from './src/$NAME'
export type { ${PASCAL}Instance } from './src/instance'
EOT

cat > "$DIR/src/$NAME.ts" <<EOT
export interface ${PASCAL}Props {}

export const ${CAMEL}Emits = {}
export type ${PASCAL}Emits = typeof ${CAMEL}Emits
EOT

cat > "$DIR/src/$NAME.vue" <<EOT
<template>
  <div :class="ns.b()">
    <slot />
  </div>
</template>

<script lang="ts" setup>
import { useNamespace } from '@rsh-ui/hooks'

import type { ${PASCAL}Props } from './$NAME'

defineOptions({
  name: 'Rsh$PASCAL',
})

defineProps<${PASCAL}Props>()

const ns = useNamespace('$NAME')
</script>
EOT

cat > "$DIR/src/instance.ts" <<EOT
import type $PASCAL from './$NAME.vue'

export type ${PASCAL}Instance = InstanceType<typeof $PASCAL> & unknown
EOT

cat > "$DIR/style/index.ts" <<EOT
import '@rsh-ui/components/base/style'
import '@rsh-ui/theme-chalk/src/$NAME.scss'
EOT

cat > "$DIR/style/css.ts" <<EOT
import '@rsh-ui/components/base/style/css'
import '@rsh-ui/theme-chalk/rsh-$NAME.css'
EOT

cat > "$DIR/__tests__/$NAME.test.ts" <<EOT
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import $PASCAL from '../src/$NAME.vue'

describe('$PASCAL', () => {
  it('renders', () => {
    const wrapper = mount($PASCAL)
    expect(wrapper.classes()).toContain('rsh-$NAME')
  })
})
EOT

cat > "$ROOT/packages/theme-chalk/src/$NAME.scss" <<EOT
@use 'mixins/mixins' as *;

@include b($NAME) {
}
EOT

echo "export * from './$NAME'" >> "$ROOT/packages/components/index.ts"
echo "@use './$NAME.scss';" >> "$ROOT/packages/theme-chalk/src/index.scss"

echo "✔ created $DIR"
echo "→ 手动在 packages/rsh-ui/component.ts 注册 Rsh$PASCAL"
