import { applyFilterAction, checkedFilterValues, equalFilterValues, resolveFilterValue, } from '../core/filters.js';
import { getNonCredentialInputAttrs } from '../core/form.js';
import { getFloatingZIndex, isImeComposing, subscribeOverlayOpen } from '../core/overlayStack.js';
import { measureNaturalHeight } from '../core/position.js';
import { computeSelectPanelPosition, filterSelectOptions, formatMultiSelectSummary, moveActiveOptionIndex, } from '../core/select.js';
function element(tag, className, text = '') {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = text;
    return node;
}
function button(className, label, onClick, signal) {
    const node = element('button', className, label);
    node.type = 'button';
    node.addEventListener('click', onClick, { signal });
    return node;
}
function icon(path) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const line = document.createElementNS(svg.namespaceURI, 'path');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('class', 'lk-icon lk-filter-icon');
    svg.setAttribute('aria-hidden', 'true');
    line.setAttribute('d', path);
    svg.append(line);
    return svg;
}
export function mountActiveFilterBar(host, options) {
    const controller = new AbortController();
    const bar = element('div', 'lk-filter-bar');
    bar.append(element('span', 'lk-filter-bar__prefix', '筛选'));
    for (const item of options.items) {
        const label = item.negated ? `排除${item.label}` : item.label;
        const chip = element('span', `lk-filter-bar__chip lk-filter-bar__chip--${item.negated ? 'danger' : 'brand'}`);
        const remove = button('lk-filter-bar__chip-remove', '', () => options.onRemove(item.key), controller.signal);
        remove.setAttribute('aria-label', `移除${label}筛选`);
        remove.append(icon('M4 4l8 8M12 4l-8 8'));
        chip.append(element('span', 'lk-filter-bar__chip-label' + (item.negated ? ' is-negated' : ''), label), element('span', 'lk-filter-bar__chip-value', item.value.join('、')), remove);
        bar.append(chip);
    }
    if (options.items.length > 1)
        bar.append(button('lk-filter-bar__clear', '清空', () => options.onClear(), controller.signal));
    host.replaceChildren();
    if (options.items.length)
        host.append(bar);
    return () => {
        controller.abort();
        bar.remove();
    };
}
let listSequence = 0;
const directions = {
    ArrowDown: 'next', ArrowUp: 'prev', Home: 'first', End: 'last',
};
function positionPanel(trigger, panel, list) {
    const rect = trigger.getBoundingClientRect();
    const viewport = window.visualViewport;
    const x = viewport?.offsetLeft ?? 0;
    const y = viewport?.offsetTop ?? 0;
    // Include the clipped part of the scrollable list when the viewport grows again.
    const estimatedHeight = measureNaturalHeight(panel, 336) + list.scrollHeight - list.clientHeight;
    const pos = computeSelectPanelPosition({ left: rect.left - x, top: rect.top - y, width: rect.width, height: rect.height }, { width: viewport?.width ?? window.innerWidth, height: viewport?.height ?? window.innerHeight }, { minWidth: 256, maxHeight: 336, estimatedHeight });
    panel.style.left = `${pos.left + x}px`;
    panel.style.top = `${pos.top + y}px`;
    panel.style.width = `${pos.width}px`;
    panel.style.maxHeight = `${pos.maxHeight}px`;
}
export function mountFilterSelect(host, options) {
    const { label, variant = 'control' } = options;
    const byValue = new Map(options.options.filter(o => o.value).map(o => [o.value, o]));
    const choices = [...byValue.values()];
    const ghost = variant === 'ghost';
    const listId = `lk-filter-${++listSequence}`;
    const trigger = button(`lk-select lk-filter-select lk-filter-select--${variant}`, '', toggle);
    const summary = element('span', 'lk-select__label');
    const glyph = icon(ghost ? 'M1.5 2.5h13L9.5 8v4l-3 1.5V8z' : 'M3.5 6L8 10.5 12.5 6');
    glyph.dataset.icon = ghost ? 'filter' : 'chevron-down';
    trigger.append(summary, glyph);
    trigger.setAttribute('role', 'combobox');
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.addEventListener('keydown', onTriggerKey);
    host.replaceChildren(trigger);
    let value = resolveFilterValue(options.value);
    let draft = value;
    let detach;
    renderSummary();
    function renderSummary() {
        const selected = draft?.values.map(key => byValue.get(key) ?? { label: key }) ?? [];
        summary.textContent = formatMultiSelectSummary(selected, {
            placeholder: ghost ? label : `全部${label}`,
            summaryPrefix: draft?.negated ? '排除' : '',
        });
        trigger.setAttribute('aria-label', selected.length ? `${label}筛选，${summary.textContent}` : `${label}筛选`);
        if (selected.length)
            trigger.dataset.active = 'true';
        else
            delete trigger.dataset.active;
        if (draft?.negated)
            trigger.dataset.negated = 'true';
        else
            delete trigger.dataset.negated;
        summary.classList.toggle('lk-select__placeholder', !ghost && !selected.length);
    }
    function close(restoreFocus = true) {
        if (!detach)
            return;
        // The consumer can synchronously destroy and remount this control in onChange.
        detach();
        const next = resolveFilterValue(draft);
        const changed = !equalFilterValues(value, next);
        if (changed)
            value = next;
        draft = value;
        renderSummary();
        if (restoreFocus)
            trigger.focus({ preventScroll: true });
        if (changed)
            options.onChange({ ...value, values: [...value.values] });
    }
    function onTriggerKey(event) {
        if (detach || event.defaultPrevented || isImeComposing(event))
            return;
        if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
            event.preventDefault();
            toggle();
        }
    }
    function toggle() {
        if (detach)
            return close();
        const controller = new AbortController();
        const { signal } = controller;
        const panel = element('div', 'lk-popover lk-filter-panel');
        const scrim = element('div', 'lk-backdrop lk-filter-scrim');
        const actions = element('div', 'lk-filter-panel__actions');
        const count = element('span', 'lk-filter-bar__prefix');
        const list = element('div', 'lk-filter-panel__list');
        const search = options.searchable ? element('input', 'lk-input lk-input--full') : null;
        let visible = choices;
        let active = -1;
        let checked = checkedFilterValues(draft, choices);
        const position = () => positionPanel(trigger, panel, list);
        function activate(index, scroll = true) {
            list.children[active]?.classList.remove('lk-option--active');
            active = index;
            const row = list.children[active];
            row?.classList.add('lk-option--active');
            for (const node of [trigger, list, search]) {
                if (row)
                    node?.setAttribute('aria-activedescendant', row.id);
                else
                    node?.removeAttribute('aria-activedescendant');
            }
            if (scroll)
                row?.scrollIntoView({ block: 'nearest' });
        }
        function updateRows() {
            count.textContent = `已选 ${checked.size} / ${choices.length}`;
            panel.toggleAttribute('data-negated', !!draft?.negated);
            const checkedHint = draft?.negated || !draft?.values.length ? '排除' : '取消';
            visible.forEach((option, i) => {
                const row = list.children[i];
                const box = row.querySelector('input');
                box.checked = checked.has(option.value);
                const hint = box.checked ? checkedHint : '选中';
                box.setAttribute('aria-label', `${hint} ${option.label}`);
                row.setAttribute('aria-selected', String(box.checked));
                row.setAttribute('data-hint', hint);
            });
        }
        function edit(action) {
            if (signal.aborted)
                return;
            draft = applyFilterAction(draft, action, choices, options.partialOptions);
            if (action.type === 'pick')
                return close();
            checked = checkedFilterValues(draft, choices);
            renderSummary();
            updateRows();
            position();
        }
        function renderRows() {
            visible = filterSelectOptions(choices, search?.value ?? '');
            list.replaceChildren(...visible.map(({ value, label }, index) => {
                const row = element('div', 'lk-option');
                row.id = `${listId}-${index}`;
                row.setAttribute('role', 'option');
                const marker = element('label', 'lk-filter-panel__marker');
                const box = document.createElement('input');
                box.type = 'checkbox';
                box.tabIndex = -1;
                box.addEventListener('change', () => edit({ type: 'toggle', value }));
                marker.append(box);
                row.append(marker, element('span', 'lk-option__label', label));
                row.addEventListener('mouseenter', () => activate(index, false));
                row.addEventListener('mousedown', event => event.preventDefault());
                row.addEventListener('click', event => {
                    if (!marker.contains(event.target))
                        edit({ type: 'pick', value });
                });
                return row;
            }));
            if (!visible.length)
                list.append(element('div', 'lk-option lk-option--disabled', '无匹配项'));
            updateRows();
            position();
            const initial = search?.value ? 0 : visible.findIndex(o => checked.has(o.value));
            activate(visible.length ? Math.max(0, initial) : -1);
        }
        function onKey(event) {
            if (isImeComposing(event) || event.defaultPrevented)
                return;
            if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                return close();
            }
            if (event.key === 'Tab') {
                const edge = event.shiftKey ? actions.querySelector('button') : list;
                if (event.target === edge || event.target === trigger)
                    close();
                return;
            }
            if (!event.composedPath().some(node => node === trigger || node === list || node === search))
                return;
            const direction = directions[event.key];
            if (direction) {
                event.preventDefault();
                activate(moveActiveOptionIndex(visible, active, direction));
            }
            else if (event.key === 'Enter' || (event.key === ' ' && event.target !== search)) {
                event.preventDefault();
                event.stopPropagation();
                const option = visible[active];
                if (option)
                    edit({ type: event.key === 'Enter' ? 'pick' : 'toggle', value: option.value });
            }
        }
        function outside(event) {
            const path = event.composedPath();
            if (![trigger, panel, scrim].some(node => path.includes(node)))
                close(false);
        }
        list.id = listId;
        list.tabIndex = 0;
        list.setAttribute('role', 'listbox');
        list.setAttribute('aria-label', label);
        list.setAttribute('aria-multiselectable', 'true');
        actions.append(count);
        for (const [type, text] of [['all', '全选'], ['invert', '反选'], ['clear', '清空']]) {
            actions.append(button('lk-filter-bar__clear', text, () => edit({ type }), signal));
        }
        panel.append(actions);
        if (search) {
            search.autocomplete = 'off';
            search.placeholder = `搜索${label}`;
            search.setAttribute('aria-label', search.placeholder);
            search.setAttribute('role', 'combobox');
            search.setAttribute('aria-expanded', 'true');
            search.setAttribute('aria-controls', listId);
            for (const [attr, val] of Object.entries(getNonCredentialInputAttrs()))
                search.setAttribute(attr, val);
            search.addEventListener('input', renderRows, { signal });
            panel.append(search);
        }
        panel.append(list);
        const z = getFloatingZIndex();
        panel.style.zIndex = String(z);
        scrim.style.zIndex = String(z - 1);
        scrim.setAttribute('aria-hidden', 'true');
        scrim.addEventListener('click', event => {
            event.stopPropagation();
            close();
        }, { signal });
        document.body.append(scrim, panel);
        trigger.setAttribute('aria-expanded', 'true');
        trigger.setAttribute('aria-controls', listId);
        const unsubscribe = subscribeOverlayOpen(() => close(false));
        detach = () => {
            detach = undefined;
            controller.abort();
            unsubscribe();
            panel.remove();
            scrim.remove();
            trigger.setAttribute('aria-expanded', 'false');
            trigger.removeAttribute('aria-controls');
            trigger.removeAttribute('aria-activedescendant');
        };
        window.addEventListener('keydown', onKey, { capture: true, signal });
        for (const type of ['pointerdown', 'mousedown', 'focusin', 'click']) {
            document.addEventListener(type, outside, { capture: true, signal });
        }
        window.addEventListener('scroll', event => {
            if (!event.composedPath().includes(panel))
                position();
        }, { capture: true, signal });
        window.addEventListener('resize', position, { signal });
        window.visualViewport?.addEventListener('resize', position, { signal });
        window.visualViewport?.addEventListener('scroll', position, { signal });
        renderRows();
        (search ?? list).focus({ preventScroll: true });
    }
    return () => {
        detach?.();
        trigger.removeEventListener('click', toggle);
        trigger.removeEventListener('keydown', onTriggerKey);
        trigger.remove();
    };
}
