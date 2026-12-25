import { defineComponent, h, mergeProps, ref, watch, type PropType } from 'vue'
import type { PopoverPlacement } from '../core/position.js'
import { renderCheckIcon, renderChevronDownIcon } from './_icons.js'
import { maybeTeleport } from './_overlay.js'
import { findEnabledIndex, nextPopoverId, resolveElement, usePopover } from './_popover.js'

export interface LkSelectOption { value: string; label: string; disabled?: boolean }
export type LkSelectSize = 'md' | 'sm'
export interface LkSelectProps {
  modelValue?: string | null; options: readonly LkSelectOption[]; placeholder?: string
  size?: LkSelectSize; disabled?: boolean; placement?: PopoverPlacement; teleportTo?: string | false
}

export const LkSelect = defineComponent({
  name: 'LkSelect',
  inheritAttrs: false,
  props: {
    modelValue: { type: null as unknown as PropType<string | null | undefined>, default: undefined },
    options: { type: Array as PropType<readonly LkSelectOption[]>, required: true },
    placeholder: { type: String, default: '请选择' },
    size: { type: String as PropType<LkSelectSize>, default: 'md' },
    disabled: { type: Boolean, default: false },
    placement: { type: String as PropType<PopoverPlacement>, default: 'bottom-start' },
    teleportTo: { type: [String, Boolean] as PropType<string | false>, default: 'body' },
  },
  emits: { 'update:modelValue': (_value: string) => true, change: (_value: string) => true },
  setup(props, { attrs, emit }) {
    const listboxId = nextPopoverId('select')
    const open = ref(false)
    const activeIndex = ref(-1)
    const triggerRef = ref<HTMLElement | null>(null)
    const panelRef = ref<HTMLElement | null>(null)
    const setTriggerRef = (el: unknown) => { triggerRef.value = resolveElement(el) }
    const setPanelRef = (el: unknown) => { panelRef.value = resolveElement(el) }
    const close = () => { open.value = false; activeIndex.value = -1 }

    const { panelStyle, updatePosition, restoreFocus } = usePopover({
      open, triggerRef, panelRef, placement: () => props.placement, matchWidth: true, onClose: close,
    })

    const initialActiveIndex = (fallback: 'first' | 'last' = 'first') => {
      const selectedIdx = props.options.findIndex((opt) => opt.value === props.modelValue && !opt.disabled)
      return selectedIdx !== -1 ? selectedIdx : findEnabledIndex(props.options, -1, fallback)
    }
    const openMenu = (fallback: 'first' | 'last' = 'first') => {
      if (props.disabled) return
      activeIndex.value = initialActiveIndex(fallback); open.value = true
    }
    const toggle = () => { if (!props.disabled) { if (open.value) close(); else openMenu('first') } }
    const selectOption = (idx: number, shouldRestoreFocus: boolean) => {
      const opt = props.options[idx]
      if (!opt || opt.disabled || props.disabled) return
      const changed = opt.value !== props.modelValue
      close()
      if (shouldRestoreFocus) restoreFocus()
      if (changed) { emit('update:modelValue', opt.value); emit('change', opt.value) }
    }

    watch(() => props.disabled, (isDisabled) => { if (isDisabled && open.value) close() })
    watch(() => props.options.map((o) => `${o.value}:${o.disabled ? 1 : 0}`).join('\0'), () => {
      if (!open.value) return
      const current = props.options[activeIndex.value]
      if (!current || current.disabled) activeIndex.value = initialActiveIndex('first')
      updatePosition()
    }, { flush: 'post' })

    const onKeydown = (e: KeyboardEvent) => {
      if (props.disabled || e.isComposing || e.keyCode === 229) return
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        if (!open.value) openMenu('first'); else activeIndex.value = findEnabledIndex(props.options, activeIndex.value, 'next')
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        if (!open.value) openMenu('last'); else activeIndex.value = findEnabledIndex(props.options, activeIndex.value, 'prev')
      } else if (e.key === 'Home' && open.value) {
        e.preventDefault(); activeIndex.value = findEnabledIndex(props.options, -1, 'first')
      } else if (e.key === 'End' && open.value) {
        e.preventDefault(); activeIndex.value = findEnabledIndex(props.options, -1, 'last')
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        if (!open.value) openMenu('first')
        else if (activeIndex.value >= 0) selectOption(activeIndex.value, true)
        else { close(); restoreFocus() }
      } else if (e.key === 'Tab' && open.value) {
        restoreFocus(); close()
      }
    }

    return () => {
      const selected = props.modelValue == null ? undefined : props.options.find((opt) => opt.value === props.modelValue)
      const activeOpt = activeIndex.value >= 0 ? props.options[activeIndex.value] : undefined
      const activeDescendant = open.value && activeOpt && !activeOpt.disabled ? `${listboxId}-opt-${activeIndex.value}` : undefined
      const trigger = h('button', mergeProps(attrs, {
        ref: setTriggerRef, type: 'button', role: 'combobox', 'aria-haspopup': 'listbox',
        'aria-expanded': String(open.value), 'aria-controls': open.value ? listboxId : undefined,
        'aria-activedescendant': activeDescendant, disabled: props.disabled,
        class: ['lk-select', props.size === 'sm' && 'lk-select--sm'],
        onClick: toggle, onKeydown,
      }), [
        selected
          ? h('span', { class: 'lk-select__label' }, selected.label)
          : h('span', { class: 'lk-select__label lk-select__placeholder' }, props.placeholder),
        h('span', { class: 'lk-select__caret', 'aria-hidden': 'true' }, [renderChevronDownIcon(14)]),
      ])
      if (!open.value) return [trigger, null]

      const panel = h('div', {
        ref: setPanelRef, id: listboxId, role: 'listbox', tabindex: -1,
        class: 'lk-popover', style: panelStyle.value, onKeydown,
      }, props.options.map((opt, idx) => {
        const isSelected = props.modelValue != null && opt.value === props.modelValue
        const isActive = idx === activeIndex.value && !opt.disabled
        return h('div', {
          key: opt.value, id: `${listboxId}-opt-${idx}`, role: 'option',
          'aria-selected': String(isSelected), 'aria-disabled': opt.disabled ? 'true' : undefined,
          class: ['lk-option', isActive && 'lk-option--active', isSelected && 'lk-option--selected', opt.disabled && 'lk-option--disabled'],
          onMousedown: (e: MouseEvent) => e.preventDefault(),
          onMouseenter: () => { if (!opt.disabled) activeIndex.value = idx },
          onClick: () => selectOption(idx, true),
        }, [h('span', { class: 'lk-option__label' }, opt.label), isSelected ? renderCheckIcon(14) : null])
      }))
      return [trigger, maybeTeleport(props.teleportTo, panel)]
    }
  },
})
