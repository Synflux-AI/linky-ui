import { Teleport, h, onBeforeMount, onBeforeUnmount, ref, watch } from 'vue';
import { isTopOverlay, popOverlay, pushOverlay, shouldIgnoreBackdropClick, } from '../core/overlayStack.js';
import { renderCloseIcon } from './_icons.js';
let titleSeq = 0;
export const nextOverlayTitleId = (prefix) => `lk-${prefix}-title-${++titleSeq}`;
export const maybeTeleport = (to, content) => to === false ? content : h(Teleport, { to }, content);
export function renderOverlayHeader(prefix, titleId, title, showClose, slots, onClose) {
    if (!slots.header && !title && !showClose)
        return null;
    const heading = slots.header ? slots.header() : title ? h('h2', { id: titleId, class: `lk-${prefix}__title` }, title) : h('span');
    const closeBtn = showClose
        ? h('button', { type: 'button', class: 'lk-btn lk-btn--icon lk-btn--sm lk-overlay-close', 'aria-label': '关闭', onClick: onClose }, [renderCloseIcon()])
        : null;
    return h('div', { class: `lk-${prefix}__header` }, [heading, closeBtn]);
}
export function useOverlayLifecycle(opts) {
    const id = Symbol(`lk-${opts.kind}`);
    const entry = ref(null);
    let active = false;
    let previousFocus = null;
    let downTarget = null;
    let downPoint = null;
    const resetPointer = () => { downTarget = null; downPoint = null; };
    const onKeydown = (e) => {
        const ke = e;
        if (ke.isComposing || ke.keyCode === 229)
            return;
        if (ke.defaultPrevented)
            return;
        if (ke.key === 'Escape' && opts.closeOnEsc() && isTopOverlay(id)) {
            ke.preventDefault();
            opts.onRequestClose();
        }
    };
    const activate = () => {
        if (active || typeof document === 'undefined')
            return;
        active = true;
        const el = document.activeElement;
        previousFocus = el && typeof el.focus === 'function' ? el : null;
        entry.value = pushOverlay(id, opts.kind);
        (typeof window !== 'undefined' ? window : document).addEventListener('keydown', onKeydown);
    };
    const deactivate = () => {
        if (!active)
            return;
        active = false;
        if (typeof document !== 'undefined') {
            ;
            (typeof window !== 'undefined' ? window : document).removeEventListener('keydown', onKeydown);
        }
        popOverlay(id);
        entry.value = null;
        resetPointer();
        const prev = previousFocus;
        previousFocus = null;
        if (prev && prev.isConnected !== false) {
            try {
                prev.focus();
            }
            catch { /* detached node */ }
        }
    };
    const onBackdropPointerdown = (e) => {
        downTarget = e.target;
        downPoint = { x: e.clientX, y: e.clientY };
    };
    const onBackdropClick = (e) => {
        const [startTarget, startPoint] = [downTarget, downPoint];
        resetPointer();
        if (!opts.closeOnBackdrop() || e.target !== e.currentTarget)
            return;
        if (shouldIgnoreBackdropClick(startTarget, e.target, startPoint, { x: e.clientX, y: e.clientY }))
            return;
        opts.onRequestClose();
    };
    onBeforeMount(() => { if (opts.open())
        activate(); });
    watch(opts.open, (isOpen) => { if (isOpen)
        activate();
    else
        deactivate(); });
    onBeforeUnmount(deactivate);
    return { entry, onBackdropPointerdown, onBackdropPointercancel: resetPointer, onBackdropClick };
}
