import { defineComponent, h, onBeforeMount, onBeforeUnmount, shallowRef, watch, type PropType } from 'vue'
import type { ToastItem, ToastStore } from '../core/toast.js'
import { renderCloseIcon } from './_icons.js'
import { maybeTeleport } from './_overlay.js'

export interface LkToastHostProps { store: ToastStore; teleportTo?: string | false }

export const LkToastHost = defineComponent({
  name: 'LkToastHost',
  inheritAttrs: false,
  props: {
    store: { type: Object as PropType<ToastStore>, required: true },
    teleportTo: { type: [String, Boolean] as PropType<string | false>, default: 'body' },
  },
  setup(props) {
    const items = shallowRef<readonly ToastItem[]>(props.store.getItems())
    let unsubscribe: (() => void) | null = null
    const bind = (store: ToastStore) => {
      unsubscribe?.()
      items.value = store.getItems()
      unsubscribe = store.subscribe((next) => { items.value = next })
    }
    onBeforeMount(() => bind(props.store))
    watch(() => props.store, bind)
    onBeforeUnmount(() => { unsubscribe?.(); unsubscribe = null })

    return () => {
      if (items.value.length === 0) return null
      const stack = h('div', { class: 'lk-toast-stack', 'aria-live': 'polite' }, items.value.map((item) =>
        h('div', {
          key: item.id, role: item.tone === 'err' ? 'alert' : 'status',
          class: ['lk-toast', `lk-toast--${item.tone}`],
        }, [
          h('span', { class: 'lk-toast__message' }, item.message),
          h('button', {
            type: 'button', class: 'lk-toast__close', 'aria-label': '关闭提示',
            onClick: () => props.store.dismiss(item.id),
          }, [renderCloseIcon(12)]),
        ]),
      ))
      return maybeTeleport(props.teleportTo, stack)
    }
  },
})
