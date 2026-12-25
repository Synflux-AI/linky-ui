import { defineComponent, h, mergeProps, type PropType } from 'vue'
import { maybeTeleport, nextOverlayTitleId, renderOverlayHeader, useOverlayLifecycle } from './_overlay.js'

export type LkDrawerSize = 'form' | 'detail' | 'wide'
export interface LkDrawerProps {
  open: boolean; title?: string; size?: LkDrawerSize; mobileFullScreen?: boolean
  closeOnBackdrop?: boolean; closeOnEsc?: boolean; showClose?: boolean; busy?: boolean; teleportTo?: string | false
}

export const LkDrawer = defineComponent({
  name: 'LkDrawer',
  inheritAttrs: false,
  props: {
    open: { type: Boolean, required: true },
    title: { type: String, default: undefined },
    size: { type: String as PropType<LkDrawerSize>, default: 'detail' },
    mobileFullScreen: { type: Boolean, default: false },
    closeOnBackdrop: { type: Boolean, default: true },
    closeOnEsc: { type: Boolean, default: true },
    showClose: { type: Boolean, default: true },
    busy: { type: Boolean, default: false },
    teleportTo: { type: [String, Boolean] as PropType<string | false>, default: 'body' },
  },
  emits: { 'update:open': (_open: boolean) => true, close: () => true },
  setup(props, { attrs, emit, slots }) {
    const titleId = nextOverlayTitleId('drawer')
    const requestClose = () => { if (props.busy) return; emit('update:open', false); emit('close') }
    const { entry, onBackdropPointerdown, onBackdropPointercancel, onBackdropClick } = useOverlayLifecycle({
      kind: 'drawer', open: () => props.open,
      closeOnBackdrop: () => !props.busy && props.closeOnBackdrop, closeOnEsc: () => !props.busy && props.closeOnEsc,
      onRequestClose: requestClose,
    })
    return () => {
      if (!props.open) return null
      const backdrop = h('div', {
        class: 'lk-backdrop lk-drawer-backdrop',
        style: entry.value ? { zIndex: String(entry.value.baseZ) } : undefined,
        onPointerdown: onBackdropPointerdown, onPointercancel: onBackdropPointercancel, onClick: onBackdropClick,
      })
      const header = renderOverlayHeader('drawer', titleId, props.title, props.showClose && !props.busy, slots, requestClose)
      const panel = h('div', mergeProps(attrs, {
        class: ['lk-drawer', `lk-drawer--${props.size}`, props.mobileFullScreen && 'lk-drawer--mobile-full'],
        role: 'dialog', 'aria-modal': 'true',
        ...(!slots.header && props.title ? { 'aria-labelledby': titleId } : {}),
        style: entry.value ? { zIndex: String(entry.value.topZ) } : undefined,
      }), [
        header,
        h('div', { class: 'lk-drawer__body' }, slots.default?.()),
        slots.footer ? h('div', { class: 'lk-drawer__footer' }, slots.footer()) : null,
      ])
      return maybeTeleport(props.teleportTo, [backdrop, panel])
    }
  },
})
