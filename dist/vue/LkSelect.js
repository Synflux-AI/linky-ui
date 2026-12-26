import { defineComponent, h, mergeProps, ref, watch, } from 'vue';
import { isImeComposing } from '../core/overlayStack.js';
import { moveActiveOptionIndex } from '../core/select.js';
import { renderCheckIcon, renderChevronDownIcon } from './_icons.js';
import { maybeTeleport } from './_overlay.js';
import { nextPopoverId, resolveElement, splitHostAttrs, usePopover } from './_popover.js';
const _LkSelect = defineComponent({
    name: 'LkSelect',
    inheritAttrs: false,
    props: {
        modelValue: { type: null, default: undefined },
        options: { type: Array, required: true },
        placeholder: { type: String, default: '请选择' },
        size: { type: String, default: 'md' },
        disabled: { type: Boolean, default: false },
        block: { type: Boolean, default: false },
        placement: { type: String, default: 'bottom-start' },
        teleportTo: { type: [String, Boolean], default: 'body' },
    },
    emits: { 'update:modelValue': (_value) => true, change: (_value) => true },
    setup(props, { attrs, emit }) {
        const listboxId = nextPopoverId('select');
        const open = ref(false);
        const activeIndex = ref(-1);
        const triggerRef = ref(null);
        const panelRef = ref(null);
        const setTriggerRef = (el) => { triggerRef.value = resolveElement(el); };
        const setPanelRef = (el) => {
            const resolved = resolveElement(el);
            if (resolved !== panelRef.value)
                panelRef.value = resolved;
        };
        const close = () => { open.value = false; activeIndex.value = -1; };
        const { panelStyle, updatePosition, restoreFocus } = usePopover({
            open, triggerRef, panelRef, placement: () => props.placement, matchWidth: true, onClose: close,
        });
        const initialActiveIndex = (fallback = 'first') => {
            const selectedIdx = props.options.findIndex((opt) => opt.value === props.modelValue && !opt.disabled);
            return selectedIdx !== -1 ? selectedIdx : moveActiveOptionIndex(props.options, -1, fallback);
        };
        const openMenu = (fallback = 'first') => {
            if (props.disabled)
                return;
            activeIndex.value = initialActiveIndex(fallback);
            open.value = true;
        };
        const toggle = () => { if (!props.disabled) {
            if (open.value)
                close();
            else
                openMenu('first');
        } };
        const selectOption = (idx, shouldRestoreFocus) => {
            const opt = props.options[idx];
            if (!opt || opt.disabled || props.disabled)
                return;
            const changed = opt.value !== props.modelValue;
            close();
            if (shouldRestoreFocus)
                restoreFocus();
            if (changed) {
                emit('update:modelValue', opt.value);
                emit('change', opt.value);
            }
        };
        watch(() => props.disabled, (isDisabled) => { if (isDisabled && open.value)
            close(); });
        watch(() => props.options.map((o) => `${o.value}:${o.disabled ? 1 : 0}`).join('\0'), () => {
            if (!open.value)
                return;
            const current = props.options[activeIndex.value];
            if (!current || current.disabled)
                activeIndex.value = initialActiveIndex('first');
            updatePosition();
        }, { flush: 'post' });
        const onKeydown = (e) => {
            if (props.disabled || isImeComposing(e))
                return;
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                if (!open.value)
                    openMenu('first');
                else
                    activeIndex.value = moveActiveOptionIndex(props.options, activeIndex.value, 'next');
            }
            else if (e.key === 'ArrowUp') {
                e.preventDefault();
                if (!open.value)
                    openMenu('last');
                else
                    activeIndex.value = moveActiveOptionIndex(props.options, activeIndex.value, 'prev');
            }
            else if (e.key === 'Home' && open.value) {
                e.preventDefault();
                activeIndex.value = moveActiveOptionIndex(props.options, -1, 'first');
            }
            else if (e.key === 'End' && open.value) {
                e.preventDefault();
                activeIndex.value = moveActiveOptionIndex(props.options, -1, 'last');
            }
            else if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                if (!open.value)
                    openMenu('first');
                else if (activeIndex.value >= 0)
                    selectOption(activeIndex.value, true);
                else {
                    close();
                    restoreFocus();
                }
            }
            else if (e.key === 'Tab' && open.value) {
                restoreFocus();
                close();
            }
        };
        return () => {
            const { hostAttrs, triggerAttrs } = splitHostAttrs(attrs);
            const selected = props.modelValue == null ? undefined : props.options.find((opt) => opt.value === props.modelValue);
            const activeOpt = activeIndex.value >= 0 ? props.options[activeIndex.value] : undefined;
            const activeDescendant = open.value && activeOpt && !activeOpt.disabled ? `${listboxId}-opt-${activeIndex.value}` : undefined;
            const trigger = h('button', mergeProps(triggerAttrs, {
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
            ]);
            const panelNode = open.value
                ? maybeTeleport(props.teleportTo, h('div', {
                    ref: setPanelRef, id: listboxId, role: 'listbox', tabindex: -1,
                    class: 'lk-popover', style: panelStyle.value, onKeydown,
                }, props.options.map((opt, idx) => {
                    const isSelected = props.modelValue != null && opt.value === props.modelValue;
                    const isActive = idx === activeIndex.value && !opt.disabled;
                    return h('div', {
                        key: opt.value, id: `${listboxId}-opt-${idx}`, role: 'option',
                        'aria-selected': String(isSelected), 'aria-disabled': opt.disabled ? 'true' : undefined,
                        class: ['lk-option', isActive && 'lk-option--active', isSelected && 'lk-option--selected', opt.disabled && 'lk-option--disabled'],
                        onMousedown: (e) => e.preventDefault(),
                        onMouseenter: () => { if (!opt.disabled)
                            activeIndex.value = idx; },
                        onClick: () => selectOption(idx, true),
                    }, [h('span', { class: 'lk-option__label' }, opt.label), isSelected ? renderCheckIcon(14) : null]);
                })))
                : null;
            return h('span', mergeProps(hostAttrs, {
                class: ['lk-select-host', props.block && 'lk-select-host--block'],
            }), [trigger, panelNode]);
        };
    },
});
export const LkSelect = _LkSelect;
