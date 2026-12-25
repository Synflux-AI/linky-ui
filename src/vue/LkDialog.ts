import { defineComponent, h, mergeProps, type PropType } from 'vue'
import { LkButton } from './LkButton.js'
import { maybeTeleport, nextOverlayTitleId, renderOverlayHeader, useOverlayLifecycle } from './_overlay.js'

export interface LkDialogProps {
  open: boolean; title?: string; width?: string; closeOnBackdrop?: boolean
  closeOnEsc?: boolean; showClose?: boolean; busy?: boolean; teleportTo?: string | false
}
export interface LkConfirmDialogProps {
  open: boolean; title: string; message?: string; confirmText?: string
  cancelText?: string; danger?: boolean; loading?: boolean; teleportTo?: string | false
}

export const LkDialog = defineComponent({
  name: 'LkDialog',
  inheritAttrs: false,
  props: {
    open: { type: Boolean, required: true },
    title: { type: String, default: undefined },
    width: { type: String, default: '448px' },
    closeOnBackdrop: { type: Boolean, default: true },
    closeOnEsc: { type: Boolean, default: true },
    showClose: { type: Boolean, default: true },
    busy: { type: Boolean, default: false },
    teleportTo: { type: [String, Boolean] as PropType<string | false>, default: 'body' },
  },
  emits: { 'update:open': (_open: boolean) => true, close: () => true },
  setup(props, { attrs, emit, slots }) {
    const titleId = nextOverlayTitleId('dialog')
    const requestClose = () => { if (props.busy) return; emit('update:open', false); emit('close') }
    const { entry, onBackdropPointerdown, onBackdropPointercancel, onBackdropClick } = useOverlayLifecycle({
      kind: 'dialog', open: () => props.open,
      closeOnBackdrop: () => !props.busy && props.closeOnBackdrop, closeOnEsc: () => !props.busy && props.closeOnEsc,
      onRequestClose: requestClose,
    })
    return () => {
      if (!props.open) return null
      const header = renderOverlayHeader('dialog', titleId, props.title, props.showClose && !props.busy, slots, requestClose)
      const panel = h('div', mergeProps(attrs, {
        class: 'lk-dialog', role: 'dialog', 'aria-modal': 'true',
        ...(!slots.header && props.title ? { 'aria-labelledby': titleId } : {}),
        style: { width: props.width, maxWidth: '100%' },
      }), [
        header,
        h('div', { class: 'lk-dialog__body' }, slots.default?.()),
        slots.footer ? h('div', { class: 'lk-dialog__footer' }, slots.footer()) : null,
      ])
      const backdrop = h('div', {
        class: 'lk-backdrop',
        style: entry.value ? { zIndex: String(entry.value.baseZ) } : undefined,
        onPointerdown: onBackdropPointerdown, onPointercancel: onBackdropPointercancel, onClick: onBackdropClick,
      }, [panel])
      return maybeTeleport(props.teleportTo, backdrop)
    }
  },
})

export const LkConfirmDialog = defineComponent({
  name: 'LkConfirmDialog',
  props: {
    open: { type: Boolean, required: true },
    title: { type: String, required: true },
    message: { type: String, default: undefined },
    confirmText: { type: String, default: '确认' },
    cancelText: { type: String, default: '取消' },
    danger: { type: Boolean, default: false },
    loading: { type: Boolean, default: false },
    teleportTo: { type: [String, Boolean] as PropType<string | false>, default: 'body' },
  },
  emits: { 'update:open': (_open: boolean) => true, confirm: () => true, cancel: () => true },
  setup(props, { emit, slots }) {
    const handleCancel = () => { if (!props.loading) { emit('update:open', false); emit('cancel') } }
    const handleConfirm = () => { if (!props.loading) emit('confirm') }
    return () => h(LkDialog, {
      open: props.open, title: props.title, width: '400px',
      busy: props.loading,
      teleportTo: props.teleportTo, onClose: handleCancel,
    }, {
      default: () => slots.default ? slots.default() : props.message ? h('p', { class: 'lk-confirm__message' }, props.message) : null,
      footer: () => [
        h(LkButton, { variant: 'secondary', disabled: props.loading, onClick: handleCancel }, () => props.cancelText),
        h(LkButton, { variant: props.danger ? 'danger' : 'primary', loading: props.loading, onClick: handleConfirm }, () => props.confirmText),
      ],
    })
  },
})
