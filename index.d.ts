import type { DefineComponent, Plugin } from 'vue'

export interface NestableHooks {
  beforeMove?: (params: { dragItem: unknown, pathFrom: number[], pathTo: number[] }) => boolean | void
}

export declare const VueNestable: DefineComponent<{
  modelValue?: unknown[]
  value?: unknown[]
  threshold?: number
  maxDepth?: number
  keyProp?: string
  classProp?: string | null
  group?: string | number
  childrenProp?: string
  collapsed?: boolean
  hooks?: NestableHooks
  rtl?: boolean
}>

export declare const VueNestableHandle: DefineComponent<{
  item?: object
}>

declare const plugin: Plugin
export default plugin
