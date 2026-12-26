import { defineComponent, h, mergeProps, nextTick, ref, watch } from 'vue';
import { isImeComposing } from '../core/overlayStack.js';
import { LkButton } from './LkButton.js';
import { renderMoreHorizontalIcon } from './_icons.js';
import { maybeTeleport } from './_overlay.js';
import { findEnabledIndex, nextPopoverId, resolveElement, splitHostAttrs, usePopover } from './_popover.js';
export const LkRowActionsMenu = defineComponent({
    name: 'LkRowActionsMenu',
    inheritAttrs: false,
    props: {
        items: { type: Array, required: true },
        label: { type: String, default: '更多操作' },
        size: { type: String, default: 'sm' },
        placement: { type: String, default: 'bottom-end' },
        disabled: { type: Boolean, default: false },
        teleportTo: { type: [String, Boolean], default: 'body' },
    },
    emits: { select: (_key) => true },
    setup(props, { attrs, emit, slots }) {
        const menuId = nextPopoverId('menu');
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
            open, triggerRef, panelRef, placement: () => props.placement, matchWidth: false, onClose: close,
        });
        const focusActiveItem = (idx) => {
            if (idx >= 0)
                panelRef.value?.querySelectorAll('[role="menuitem"]')[idx]?.focus();
        };
        const openWithFocus = (dir) => {
            if (props.disabled)
                return;
            const idx = findEnabledIndex(props.items, -1, dir);
            activeIndex.value = idx;
            open.value = true;
            void nextTick(() => { if (open.value && activeIndex.value === idx)
                focusActiveItem(idx); });
        };
        const toggle = () => {
            if (props.disabled)
                return;
            if (open.value)
                close();
            else {
                activeIndex.value = -1;
                open.value = true;
            }
        };
        const selectItem = (idx, shouldRestoreFocus = true) => {
            const item = props.items[idx];
            if (!item || item.disabled || props.disabled)
                return;
            close();
            if (shouldRestoreFocus)
                restoreFocus();
            emit('select', item.key);
        };
        watch(() => props.disabled, (isDisabled) => { if (isDisabled && open.value)
            close(); });
        watch(() => props.items.map((it) => `${it.key}:${it.disabled ? 1 : 0}:${it.dividerBefore ? 1 : 0}`).join('\0'), () => {
            if (!open.value)
                return;
            const current = props.items[activeIndex.value];
            if (activeIndex.value >= 0 && (!current || current.disabled))
                activeIndex.value = -1;
            if (typeof document !== 'undefined' && panelRef.value) {
                const focused = document.activeElement;
                const insidePanel = focused != null && panelRef.value.contains(focused);
                const insideTrigger = focused != null && triggerRef.value != null && triggerRef.value.contains(focused);
                const focusedDisabled = focused != null && 'disabled' in focused && Boolean(focused.disabled);
                if ((!insidePanel && !insideTrigger) || (insidePanel && focusedDisabled))
                    panelRef.value.focus();
            }
            updatePosition();
        }, { flush: 'post' });
        const onKeydown = (e) => {
            if (props.disabled || isImeComposing(e))
                return;
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                if (!open.value)
                    openWithFocus('first');
                else {
                    activeIndex.value = findEnabledIndex(props.items, activeIndex.value, 'next');
                    focusActiveItem(activeIndex.value);
                }
            }
            else if (e.key === 'ArrowUp') {
                e.preventDefault();
                if (!open.value)
                    openWithFocus('last');
                else {
                    activeIndex.value = findEnabledIndex(props.items, activeIndex.value, 'prev');
                    focusActiveItem(activeIndex.value);
                }
            }
            else if (e.key === 'Home' && open.value) {
                e.preventDefault();
                activeIndex.value = findEnabledIndex(props.items, -1, 'first');
                focusActiveItem(activeIndex.value);
            }
            else if (e.key === 'End' && open.value) {
                e.preventDefault();
                activeIndex.value = findEnabledIndex(props.items, -1, 'last');
                focusActiveItem(activeIndex.value);
            }
            else if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                if (!open.value)
                    openWithFocus('first');
                else if (activeIndex.value >= 0)
                    selectItem(activeIndex.value, true);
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
            const trigger = slots.trigger
                ? h('span', mergeProps(triggerAttrs, { ref: setTriggerRef, style: { display: 'inline-flex' }, onKeydown }), slots.trigger({ open: open.value, toggle, disabled: props.disabled }))
                : h(LkButton, mergeProps(triggerAttrs, {
                    ref: setTriggerRef, icon: true, size: props.size, variant: 'ghost', disabled: props.disabled,
                    ...(triggerAttrs['aria-label'] == null ? { 'aria-label': props.label } : {}),
                    'aria-haspopup': 'menu', 'aria-expanded': String(open.value),
                    'aria-controls': open.value ? menuId : undefined,
                    onClick: toggle, onKeydown,
                }), () => renderMoreHorizontalIcon(14));
            let panelNode = null;
            if (open.value) {
                const children = [];
                props.items.forEach((item, idx) => {
                    if (item.dividerBefore && idx > 0) {
                        children.push(h('div', { key: `sep-${item.key}-${idx}`, role: 'separator', class: 'lk-menu__divider' }));
                    }
                    children.push(h('button', {
                        key: item.key, type: 'button', role: 'menuitem', tabindex: -1,
                        disabled: item.disabled, 'aria-disabled': item.disabled ? 'true' : undefined,
                        class: ['lk-menu__item', idx === activeIndex.value && !item.disabled && 'lk-menu__item--active', item.danger && 'lk-menu__item--danger'],
                        onMouseenter: () => { if (!item.disabled)
                            activeIndex.value = idx; },
                        onClick: () => selectItem(idx, true),
                    }, item.label));
                });
                const panel = h('div', {
                    ref: setPanelRef, id: menuId, role: 'menu', tabindex: -1,
                    class: 'lk-popover lk-menu', style: panelStyle.value, onKeydown,
                }, children);
                panelNode = maybeTeleport(props.teleportTo, panel);
            }
            return h('span', mergeProps(hostAttrs, {
                class: 'lk-row-actions-host',
            }), [trigger, panelNode]);
        };
    },
});
