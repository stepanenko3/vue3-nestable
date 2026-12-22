<template>
  <div
    draggable="true"
    class="nestable-handle"
    @dragstart="dragstart"
    @touchstart="dragstart"
    @touchend="touchend"
    @touchmove="touchmove"
  >
    <slot />
  </div>
</template>

<script>
  import groupsObserver from '../mixins/groups-observer.js'

  export default {
    name: 'VueNestableHandle',

    mixins: [groupsObserver],

    props: {
      item: {
        type: Object,
        required: false,
        default: () => ({})
      }
    },

    inject: ['group', 'onDragEnd'],

    methods: {
      isEmpty(obj) {
        if (obj == null) return true

        return Object.keys(obj).length === 0
      },
      dragstart(event) {
        const item = this.isEmpty(this.item) ? this.$parent.item : this.item
        this.notifyDragStart(this.group, event, item)
      },
      touchend(event) {
        this.onDragEnd(event)
      },
      touchmove(event) {
        this.notifyMouseMove(this.group, event)
      }
    }
  }
</script>