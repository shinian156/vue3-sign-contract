# Vue3 项目代码规范

## 文件命名
- 组件文件：使用 PascalCase（如 `SignatureCanvas.vue`）
- 工具函数：使用 camelCase（如 `useSignature.ts`）

## Vue3 组件规范
- 使用 `<script setup>` 语法糖
- 使用 Composition API
- Props 使用 TypeScript 类型定义或 PropType
- 使用 defineEmits 定义事件
- 避免使用 this

## 样式规范
- 使用 scoped 样式
- 优先使用 CSS 变量
- 使用 BEM 命名规范（可选）
- 移动端使用 rem 单位

## 性能优化
- 使用 v-memo 优化列表渲染
- 使用 defineAsyncComponent 懒加载
- 使用 shallowRef 处理大型对象

## 最佳实践
- 提取可复用的逻辑为 composables
- 使用 Pinia 进行状态管理
- 组件保持单一职责
- 合理使用 computed 和 watch
