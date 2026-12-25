import { defineComponent, h, mergeProps, onBeforeUnmount, ref, watch, } from 'vue';
import { getFloatingZIndex, subscribeOverlayOpen } from '../core/overlayStack.js';
import { computePopoverPosition, measureNaturalHeight } from '../core/position.js';
import { renderInfoIcon } from './_icons.js';
import { maybeTeleport } from './_overlay.js';
import { areStylesEqual, focusElement, nextPopoverId, resolveElement } from './_popover.js';
function isInside(el, target, path) {
    if (!el)
        return false;
    if (target && (target === el || path.includes(el)))
        return true;
    return typeof Node !== 'undefined' && target instanceof Node && el.contains(target);
}
export const LkInfoTip = defineComponent({
    name: 'LkInfoTip',
    inheritAttrs: false,
    props: {
        label: { type: String, required: true },
        text: { type: String, default: undefined },
        points: { type: Array, default: undefined },
        placement: { type: String, default: 'top-start' },
        teleportTo: { type: [String, Boolean], default: 'body' },
        closeDelayMs: { type: Number, default: 100 },
    },
    slots: Object,
    setup(props, { attrs, slots }) {
        const tipId = nextPopoverId('info-tip');
        const triggerRef = ref(null);
        const panelRef = ref(null);
        const open = ref(false);
        const pinned = ref(false);
        const panelStyle = ref({ position: 'fixed', top: '0px', left: '0px', zIndex: '60' });
        const setTriggerRef = (el) => {
            const resolved = resolveElement(el);
            if (resolved !== triggerRef.value)
                triggerRef.value = resolved;
        };
        const setPanelRef = (el) => {
            const resolved = resolveElement(el);
            if (resolved === panelRef.value)
                return;
            panelRef.value = resolved;
        };
        let closeTimer = null;
        let listening = false;
        let suppressNextFocus = false;
        let unsubOverlay = null;
        const clearCloseTimer = () => {
            if (closeTimer !== null) {
                globalThis.clearTimeout(closeTimer);
                closeTimer = null;
            }
        };
        const updatePosition = () => {
            if (!open.value || typeof window === 'undefined')
                return;
            const anchorEl = triggerRef.value;
            const panelEl = panelRef.value;
            if (!anchorEl || !panelEl)
                return;
            const a = anchorEl.getBoundingClientRect();
            const p = panelEl.getBoundingClientRect();
            const panelWidth = p.width || panelEl.offsetWidth || Math.min(320, window.innerWidth - 24);
            const panelHeight = Math.max(p.height || 0, measureNaturalHeight(panelEl, 0)) || 100;
            const pos = computePopoverPosition({ top: a.top, left: a.left, width: a.width, height: a.height, bottom: a.bottom, right: a.right }, { width: panelWidth, height: panelHeight }, { width: window.innerWidth, height: window.innerHeight }, { placement: props.placement, offset: 8, padding: 12 });
            const nextStyle = {
                position: 'fixed',
                top: `${pos.top}px`,
                left: `${pos.left}px`,
                maxHeight: `${pos.maxHeight}px`,
                zIndex: String(getFloatingZIndex()),
            };
            if (!areStylesEqual(panelStyle.value, nextStyle))
                panelStyle.value = nextStyle;
        };
        const close = () => {
            clearCloseTimer();
            pinned.value = false;
            open.value = false;
        };
        const show = (pin = false) => {
            clearCloseTimer();
            if (pin)
                pinned.value = true;
            open.value = true;
        };
        const scheduleClose = () => {
            if (!open.value || pinned.value)
                return;
            clearCloseTimer();
            const delay = Math.max(0, props.closeDelayMs);
            closeTimer = globalThis.setTimeout(() => {
                closeTimer = null;
                if (!pinned.value)
                    open.value = false;
            }, delay);
        };
        const onClick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (open.value && pinned.value)
                close();
            else
                show(true);
        };
        const onTriggerKeydown = (e) => {
            if (e.isComposing || e.keyCode === 229)
                return;
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                e.stopPropagation();
                if (open.value && pinned.value)
                    close();
                else
                    show(true);
            }
        };
        const onGlobalKeydown = (e) => {
            if (!open.value)
                return;
            const ke = e;
            if (ke.isComposing || ke.keyCode === 229 || ke.defaultPrevented || ke.key !== 'Escape')
                return;
            ke.preventDefault();
            ke.stopPropagation();
            const activeEl = typeof document !== 'undefined' ? document.activeElement : null;
            const focusWasInPanel = isInside(panelRef.value, activeEl, []);
            close();
            if (focusWasInPanel) {
                suppressNextFocus = true;
                try {
                    focusElement(triggerRef.value);
                }
                finally {
                    suppressNextFocus = false;
                }
            }
        };
        const onScroll = (e) => {
            const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
            if (isInside(panelRef.value, e.target, path))
                return;
            updatePosition();
        };
        const onPointerdown = (e) => {
            if (!open.value)
                return;
            const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
            if (isInside(triggerRef.value, e.target, path) || isInside(panelRef.value, e.target, path))
                return;
            close();
        };
        const addListeners = () => {
            if (listening || typeof document === 'undefined')
                return;
            listening = true;
            (typeof window !== 'undefined' ? window : document).addEventListener('keydown', onGlobalKeydown, true);
            document.addEventListener('pointerdown', onPointerdown, true);
            if (typeof window !== 'undefined') {
                window.addEventListener('resize', updatePosition);
                window.addEventListener('scroll', onScroll, true);
            }
            unsubOverlay = subscribeOverlayOpen(() => { if (open.value)
                close(); });
        };
        const removeListeners = () => {
            if (!listening)
                return;
            listening = false;
            if (typeof document !== 'undefined') {
                ;
                (typeof window !== 'undefined' ? window : document).removeEventListener('keydown', onGlobalKeydown, true);
                document.removeEventListener('pointerdown', onPointerdown, true);
            }
            if (typeof window !== 'undefined') {
                window.removeEventListener('resize', updatePosition);
                window.removeEventListener('scroll', onScroll, true);
            }
            unsubOverlay?.();
            unsubOverlay = null;
        };
        watch(open, (isOpen) => {
            if (isOpen) {
                const initialStyle = { position: 'fixed', top: '0px', left: '0px', zIndex: String(getFloatingZIndex()) };
                if (!areStylesEqual(panelStyle.value, initialStyle))
                    panelStyle.value = initialStyle;
                addListeners();
            }
            else {
                removeListeners();
            }
        }, { flush: 'sync' });
        watch([open, panelRef, () => props.placement], ([isOpen, el]) => {
            if (isOpen && el)
                updatePosition();
        }, { flush: 'post' });
        onBeforeUnmount(() => {
            clearCloseTimer();
            removeListeners();
        });
        return () => {
            const hasPoints = props.points && props.points.length > 0;
            const content = [];
            if (hasPoints) {
                if (props.points.length > 1) {
                    content.push(h('ol', { class: 'lk-info-tip__list' }, props.points.map((point, idx) => h('li', { key: `${idx}-${point}` }, point))));
                }
                else {
                    content.push(h('p', { class: 'lk-info-tip__text' }, props.points[0]));
                }
            }
            else if (props.text) {
                content.push(h('p', { class: 'lk-info-tip__text' }, props.text));
            }
            if (slots.default)
                content.push(slots.default());
            return h('span', mergeProps(attrs, {
                class: 'lk-info-tip',
                onMouseenter: () => show(false),
                onMouseleave: scheduleClose,
            }), [
                // Render trigger as span[role="button"] so nesting inside <label> does not hijack the associated input.
                h('span', {
                    ref: setTriggerRef,
                    role: 'button',
                    tabindex: 0,
                    'data-test': 'info-tip',
                    'aria-label': props.label,
                    'aria-haspopup': 'dialog',
                    'aria-expanded': String(open.value),
                    'aria-controls': open.value ? tipId : undefined,
                    class: 'lk-info-tip__trigger',
                    onFocus: () => { if (!suppressNextFocus)
                        show(false); },
                    onBlur: scheduleClose,
                    onKeydown: onTriggerKeydown,
                    onClick,
                }, slots.trigger ? [slots.trigger({ open: open.value })] : [renderInfoIcon(14)]),
                open.value
                    ? maybeTeleport(props.teleportTo, h('div', {
                        ref: setPanelRef,
                        id: tipId,
                        role: 'dialog',
                        'data-test': 'info-tip-content',
                        'aria-label': props.label,
                        class: 'lk-info-tip__panel',
                        style: panelStyle.value,
                        onMouseenter: clearCloseTimer,
                        onMouseleave: scheduleClose,
                        onFocusin: clearCloseTimer,
                        onFocusout: scheduleClose,
                    }, content))
                    : null,
            ]);
        };
    },
});
