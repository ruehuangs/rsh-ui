<script setup>
import Basic from '../examples/button/basic.vue'
import Disabled from '../examples/button/disabled.vue'
import Size from '../examples/button/size.vue'
import Group from '../examples/button/group.vue'
</script>

# Button 按钮

## 基础用法

使用 `type`、`plain`、`round` 定义样式。

<div class="demo"><Basic /></div>

<<< ../examples/button/basic.vue

## 禁用状态

<div class="demo"><Disabled /></div>

<<< ../examples/button/disabled.vue

## 尺寸

<div class="demo"><Size /></div>

<<< ../examples/button/size.vue

## 按钮组

<div class="demo"><Group /></div>

<<< ../examples/button/group.vue

## API

### Button Attributes

| 属性        | 说明           | 类型                                                                     | 默认值     |
| ----------- | -------------- | ------------------------------------------------------------------------ | ---------- |
| type        | 类型           | `'default' \| 'primary' \| 'success' \| 'warning' \| 'info' \| 'danger'` | —          |
| size        | 尺寸           | `'large' \| 'default' \| 'small'`                                        | —          |
| plain       | 朴素按钮       | `boolean`                                                                | `false`    |
| round       | 圆角按钮       | `boolean`                                                                | `false`    |
| circle      | 圆形按钮       | `boolean`                                                                | `false`    |
| loading     | 加载中         | `boolean`                                                                | `false`    |
| disabled    | 禁用           | `boolean`                                                                | `false`    |
| native-type | 原生 type      | `'button' \| 'submit' \| 'reset'`                                        | `'button'` |
| tag         | 自定义元素标签 | `string \| Component`                                                    | `'button'` |

### Button Events

| 事件名 | 说明                        | 类型                        |
| ------ | --------------------------- | --------------------------- |
| click  | 点击（禁用 / 加载中不触发） | `(evt: MouseEvent) => void` |

### ButtonGroup Attributes

| 属性 | 说明         | 类型      | 默认值 |
| ---- | ------------ | --------- | ------ |
| size | 组内按钮尺寸 | 同 Button | —      |
| type | 组内按钮类型 | 同 Button | —      |
