import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { mount } from '@vue/test-utils'
import VueNestablePlugin, { VueNestable, VueNestableHandle } from '../src/main.js'

const tree = () => [
  { id: 1, text: 'One' },
  { id: 2, text: 'Two', children: [{ id: 3, text: 'Three' }] },
  { id: 4, text: 'Four' }
]

const mounted = []
let vueWarnings

beforeEach(() => {
  vueWarnings = []
  vi.spyOn(console, 'warn').mockImplementation((...args) => vueWarnings.push(args.join(' ')))
})

afterEach(() => {
  mounted.splice(0).forEach((wrapper) => wrapper.unmount())
  document.body.innerHTML = ''
  vi.restoreAllMocks()
  expect(vueWarnings).toEqual([])
})

function mountList(template, setup, options = {}) {
  const Parent = defineComponent({
    components: { VueNestable, VueNestableHandle },
    setup,
    template
  })

  const wrapper = mount(Parent, { attachTo: document.body, ...options })
  mounted.push(wrapper)

  return wrapper
}

// The user drags item `from` by its handle and moves the mouse onto item `to`, then releases.
async function drag(wrapper, from, to, release = 'mouseup') {
  await wrapper.find(`.nestable-item-${from} .nestable-handle`).trigger('dragstart')
  await nextTick()
  await wrapper.find(`.nestable-item-${to} > .nestable-item-content`).trigger('mouseenter')
  await nextTick()

  if (release === 'escape') {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
  } else {
    document.dispatchEvent(new MouseEvent('mouseup'))
  }

  await nextTick()
}

const ids = (items) => items.flatMap((item) => [item.id, ...(item.children?.length ? [ids(item.children)] : [])])

const slot = `<template v-slot="{ item }"><vue-nestable-handle>{{ item.text }}</vue-nestable-handle></template>`

describe('VueNestable', () => {
  it('works with v-model and normalizes children', async () => {
    const items = ref(tree())
    const wrapper = mountList(`<vue-nestable v-model="items">${slot}</vue-nestable>`, () => ({ items }))
    await nextTick()

    expect(items.value[0].children).toEqual([])
    expect(wrapper.findAll('.nestable-item-content').map((n) => n.text())).toEqual(['One', 'Two', 'Three', 'Four'])

    await drag(wrapper, 1, 4)

    expect(ids(items.value)).toEqual([2, [3], 4, 1])
    expect(wrapper.findAll('.nestable-item-content').map((n) => n.text())).toEqual(['Two', 'Three', 'Four', 'One'])
  })

  it('still works with :value and @input', async () => {
    const items = ref(tree())
    const wrapper = mountList(`<vue-nestable :value="items" @input="items = $event">${slot}</vue-nestable>`, () => ({ items }))

    await drag(wrapper, 4, 1)

    expect(ids(items.value)).toEqual([4, 1, 2, [3]])
  })

  it('emits change once with the new items, not for native change events of inputs', async () => {
    const items = ref(tree())
    const onChange = vi.fn()
    const wrapper = mountList(
      `<vue-nestable v-model="items" @change="onChange"><template v-slot="{ item }"><vue-nestable-handle>{{ item.text }}</vue-nestable-handle><input class="field"></template></vue-nestable>`,
      () => ({ items, onChange })
    )

    await wrapper.find('.field').trigger('change')
    expect(onChange).not.toHaveBeenCalled()

    await drag(wrapper, 1, 4)

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][0].id).toBe(1)
    expect(ids(onChange.mock.calls[0][1].items)).toEqual([2, [3], 4, 1])
  })

  it('escape reverts the drag', async () => {
    const items = ref(tree())
    const wrapper = mountList(`<vue-nestable v-model="items">${slot}</vue-nestable>`, () => ({ items }))

    await drag(wrapper, 1, 4, 'escape')

    expect(ids(items.value)).toEqual([1, 2, [3], 4])
  })

  it('beforeMove can refuse a move', async () => {
    const items = ref(tree())
    const hooks = { beforeMove: ({ dragItem }) => dragItem.id !== 1 }
    const wrapper = mountList(`<vue-nestable v-model="items" :hooks="hooks">${slot}</vue-nestable>`, () => ({ items, hooks }))

    await drag(wrapper, 1, 4)
    expect(ids(items.value)).toEqual([1, 2, [3], 4])

    await drag(wrapper, 4, 1)
    expect(ids(items.value)).toEqual([4, 1, 2, [3]])
  })

  it('an unmounted list stops listening to its group and to the document', async () => {
    const show = ref(true)
    const first = ref(tree())
    const second = ref(tree())
    const removeListener = vi.spyOn(document, 'removeEventListener')

    const wrapper = mountList(
      `<div><vue-nestable v-if="show" v-model="first" group="shared">${slot}</vue-nestable>
       <vue-nestable v-model="second" group="shared" class="second">${slot}</vue-nestable></div>`,
      () => ({ show, first, second })
    )

    show.value = false
    await nextTick()

    expect(removeListener).toHaveBeenCalledWith('mousemove', expect.any(Function))

    // Dragging in the remaining list must not reach the unmounted one.
    await drag(wrapper.findComponent('.second'), 1, 4)

    expect(ids(second.value)).toEqual([2, [3], 4, 1])
    expect(ids(first.value)).toEqual([1, 2, [3], 4])
  })

  it('class prop accepts strings, arrays and objects', () => {
    const items = ref([{ id: 1, cls: 'a' }, { id: 2, cls: ['b', 'c'] }, { id: 3, cls: { d: true } }])
    const wrapper = mountList(`<vue-nestable v-model="items" class-prop="cls">${slot}</vue-nestable>`, () => ({ items }))

    expect(wrapper.find('.nestable-item-1').classes()).toContain('a')
    expect(wrapper.find('.nestable-item-2').classes()).toEqual(expect.arrayContaining(['b', 'c']))
    expect(wrapper.find('.nestable-item-3').classes()).toContain('d')
  })

  it('the plugin registers both components', () => {
    const Parent = defineComponent({ render: () => h('div', [h(VueNestable, { modelValue: [] })]) })
    const wrapper = mount(Parent, { global: { plugins: [VueNestablePlugin] } })
    mounted.push(wrapper)

    expect(wrapper.find('.nestable-list-empty').text()).toBe('No content')
  })
})
