<template>
  <li>
    <div class="nestable-list-empty" @mouseenter="onMouseEnter">
      <slot />
    </div>
  </li>
</template>

<script>
  import groupsObserver from '../mixins/groups-observer.js'

  export default {
    name: 'NestablePlaceholder',

    mixins: [groupsObserver],

    props: {
      index: {
        type: Number,
        required: false,
        default: null
      },
      options: {
        type: Object,
        required: false,
        default: () => ({})
      }
    },

    inject: ['listId', 'group'],

    computed: {
      isDragging() {
        const dragItem = this.options.dragItem
        return dragItem
      }
    },

    methods: {
      onMouseEnter(event) {
        if (!this.options.dragItem) return

        this.notifyMouseEnter(this.group, event, this.listId, null)
      }
    }
  }
</script>