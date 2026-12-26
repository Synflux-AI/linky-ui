import { formatBusinessDate, formatBusinessDateTime, parseBusinessDateTime, typeClockInput, validateCustomRange, } from '../core/businessTime.js';
import { buildMonthGrid, pickRangeDate, WEEKDAY_LABELS } from '../core/calendar.js';
import { computePopoverPosition } from '../core/position.js';
import { getFloatingZIndex, isImeComposing, subscribeOverlayOpen } from '../core/overlayStack.js';
function element(tag, className, text = '') {
    const el = document.createElement(tag);
    el.className = className;
    el.textContent = text;
    return el;
}
function button(className, label, action) {
    const el = element('button', className, label);
    el.type = 'button';
    el.onclick = action;
    return el;
}
function caret(direction) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '14');
    svg.setAttribute('height', '14');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(svg.namespaceURI, 'path');
    path.setAttribute('d', { left: 'M10 4 6 8l4 4', right: 'm6 4 4 4-4 4', down: 'm4 6 4 4 4-4' }[direction]);
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '1.6');
    svg.append(path);
    return svg;
}
function customPicker(options, close) {
    const { nowMs } = options;
    const minMs = Math.ceil(options.minMs / 1000) * 1000;
    const today = formatBusinessDate(nowMs);
    const earliest = formatBusinessDate(minMs);
    const start = formatBusinessDateTime(Math.max(minMs, options.startMs), true);
    const end = formatBusinessDateTime(options.endMs < minMs ? nowMs : Math.min(nowMs, options.endMs), true);
    let dates = { start: start.slice(0, 10), end: end.slice(0, 10) };
    let slot = 'start';
    let month = dates.start.slice(0, 7);
    const panel = element('div', 'lk-date-range__panel lk-log-range__custom');
    const header = element('div', 'lk-date-range__header');
    header.append(element('strong', 'lk-date-range__title', '自定义时间'), element('span', 'lk-date-range__tz', '北京时间 UTC+8'));
    const body = element('div', 'lk-date-range__body');
    const slots = element('div', 'lk-date-range__slots');
    const clocks = element('div', 'lk-date-range__slots');
    const nav = element('div', 'lk-date-range__nav');
    const weekdays = element('div', 'lk-date-range__weekdays');
    for (const day of WEEKDAY_LABELS)
        weekdays.append(element('span', '', day));
    const grid = element('div', 'lk-date-range__grid');
    grid.setAttribute('role', 'group');
    const summary = element('div', 'lk-date-range__summary');
    const footer = element('div', 'lk-date-range__footer');
    const apply = button('lk-btn lk-btn--primary lk-btn--sm', '应用', () => {
        const { startMs, endMs } = validate();
        if (!apply.disabled) {
            close();
            options.onChange({ startMs, endMs });
        }
    });
    footer.append(button('lk-btn lk-btn--secondary lk-btn--sm', '取消', close), apply);
    const buttons = {};
    const inputs = {};
    for (const side of ['start', 'end']) {
        const label = side === 'start' ? '开始' : '结束';
        const sidePanel = element('div', 'lk-date-range__slot');
        const pick = button('lk-date-range__slot-btn', '', () => {
            slot = side;
            month = dates[side].slice(0, 7);
            render();
        });
        buttons[side] = pick;
        sidePanel.append(element('span', 'lk-date-range__slot-label', label), pick);
        slots.append(sidePanel);
        const input = element('input', 'lk-input lk-input--full');
        input.setAttribute('aria-label', label + '时间');
        input.inputMode = 'numeric';
        input.placeholder = '时:分:秒';
        input.value = (side === 'start' ? start : end).slice(11);
        input.oninput = () => {
            const next = typeClockInput(input.value, true);
            if (next !== input.value)
                input.value = next;
            validate();
        };
        input.onblur = () => {
            if (/^\d{2}:\d{2}$/.test(input.value))
                input.value += ':00';
            validate();
        };
        clocks.append(input);
        inputs[side] = input;
    }
    function validate() {
        const instant = (side) => {
            const value = inputs[side].value;
            return /^\d{2}:\d{2}(:\d{2})?$/.test(value) ? parseBusinessDateTime(dates[side] + 'T' + value).getTime() : NaN;
        };
        const startMs = instant('start');
        const endMs = instant('end');
        const check = validateCustomRange(startMs, endMs, { nowMs });
        const message = startMs < minMs ? '最早可选 ' + formatBusinessDateTime(minMs, true) : check.message;
        apply.disabled = !!message;
        summary.classList.toggle('lk-date-range__summary--err', apply.disabled);
        summary.setAttribute('role', apply.disabled ? 'alert' : 'status');
        summary.textContent = message || '共 ' + check.durationLabel;
        return { startMs, endMs };
    }
    const monthLabel = element('span', 'lk-date-range__month');
    function step(offset) {
        const date = new Date(month + '-01T00:00:00Z');
        date.setUTCMonth(date.getUTCMonth() + offset);
        month = date.toISOString().slice(0, 7);
        render();
    }
    const arrow = 'lk-btn lk-btn--ghost lk-btn--icon lk-btn--sm';
    const prev = button(arrow, '', () => step(-1));
    const next = button(arrow, '', () => step(1));
    prev.setAttribute('aria-label', '上个月');
    next.setAttribute('aria-label', '下个月');
    prev.append(caret('left'));
    next.append(caret('right'));
    nav.append(prev, monthLabel, next);
    function render() {
        for (const side of ['start', 'end']) {
            buttons[side].textContent = dates[side];
            buttons[side].classList.toggle('is-active', slot === side);
            buttons[side].setAttribute('aria-pressed', String(slot === side));
        }
        grid.setAttribute('aria-label', slot === 'start' ? '开始日期' : '结束日期');
        monthLabel.textContent = month.slice(0, 4) + ' 年 ' + Number(month.slice(5)) + ' 月';
        prev.disabled = month <= earliest.slice(0, 7);
        next.disabled = month >= today.slice(0, 7);
        const days = buildMonthGrid(Number(month.slice(0, 4)), Number(month.slice(5)), {
            minDate: earliest, maxDate: today, today, rangeStart: dates.start, rangeEnd: dates.end,
        });
        grid.replaceChildren(...days.map(day => {
            const cell = button('lk-date-range__cell', String(day.day), () => {
                const picked = pickRangeDate(dates, day.date, slot);
                dates = picked;
                slot = picked.nextSlot;
                month = day.date.slice(0, 7);
                render();
                grid.querySelector('[aria-label="' + day.date + '"]')?.focus({ preventScroll: true });
            });
            cell.disabled = day.disabled;
            cell.setAttribute('aria-label', day.date);
            cell.setAttribute('aria-pressed', String(day.isStart || day.isEnd));
            cell.classList.toggle('is-today', day.isToday);
            cell.classList.toggle('is-outside', !day.inMonth);
            cell.classList.toggle('is-in-range', day.inRange);
            cell.classList.toggle('is-start', day.isStart);
            cell.classList.toggle('is-end', day.isEnd);
            return cell;
        }));
        validate();
    }
    const shortcuts = element('div', 'lk-date-range__presets');
    shortcuts.append(button('lk-date-range__preset', '全天', () => {
        inputs.start.value = dates.start === earliest ? formatBusinessDateTime(minMs, true).slice(11) : '00:00:00';
        inputs.end.value = dates.end === today ? formatBusinessDateTime(nowMs, true).slice(11) : '23:59:59';
        validate();
    }), button('lk-date-range__preset', '当前时间', () => {
        inputs.start.value = inputs.end.value = formatBusinessDateTime(nowMs, true).slice(11);
        validate();
    }));
    render();
    body.append(slots, nav, weekdays, grid, shortcuts, clocks, summary);
    panel.append(header, body, footer);
    return panel;
}
/** Controlled log range selector. Pass UTC epoch milliseconds and remount after committing a selection. */
export function mountLogRangeControl(host, options) {
    const desktop = element('div', 'lk-segmented lk-time-range');
    desktop.setAttribute('role', 'group');
    desktop.setAttribute('aria-label', '日志时间范围');
    const scrim = element('div', 'lk-backdrop lk-log-range__scrim');
    scrim.setAttribute('aria-hidden', 'true');
    scrim.onclick = () => close(true);
    let panel;
    let trigger;
    let unsubscribe;
    function position() {
        if (!panel || !trigger)
            return;
        if (window.getComputedStyle(trigger).display === 'none' || (trigger !== mobile && window.getComputedStyle(desktop).display === 'none'))
            return close(false);
        panel.style.maxHeight = '';
        const viewport = window.visualViewport;
        const x = viewport?.offsetLeft ?? 0;
        const y = viewport?.offsetTop ?? 0;
        const rect = trigger.getBoundingClientRect();
        const pos = computePopoverPosition({ top: rect.top - y, left: rect.left - x, width: rect.width, height: rect.height }, panel.getBoundingClientRect(), { width: viewport?.width ?? window.innerWidth, height: viewport?.height ?? window.innerHeight }, { placement: 'bottom-end' });
        panel.style.left = pos.left + x + 'px';
        panel.style.top = pos.top + y + 'px';
        panel.style.maxHeight = pos.maxHeight + 'px';
    }
    function outside(event) {
        if (event.target !== scrim && !panel?.contains(event.target) && !trigger?.contains(event.target))
            close(false);
    }
    function escape(event) {
        if (event.key === 'Escape' && !isImeComposing(event)) {
            event.preventDefault();
            event.stopPropagation();
            close(true);
        }
    }
    function close(restore) {
        if (!panel)
            return;
        scrim.remove();
        panel.remove();
        panel = undefined;
        trigger?.setAttribute('aria-expanded', 'false');
        if (restore)
            trigger?.focus({ preventScroll: true });
        trigger = undefined;
        unsubscribe?.();
        document.removeEventListener('pointerdown', outside, true);
        document.removeEventListener('focusin', outside);
        document.removeEventListener('keydown', escape, true);
        window.visualViewport?.removeEventListener('resize', position);
        window.visualViewport?.removeEventListener('scroll', position);
        window.removeEventListener('resize', position);
        window.removeEventListener('scroll', position, true);
    }
    function show(anchor, content, label) {
        close(false);
        panel = content;
        trigger = anchor;
        trigger.setAttribute('aria-expanded', 'true');
        panel.setAttribute('role', 'dialog');
        panel.setAttribute('aria-label', label);
        const z = getFloatingZIndex();
        panel.style.zIndex = String(z);
        scrim.style.zIndex = String(z - 1);
        document.body.append(scrim, panel);
        position();
        if (!panel)
            return;
        unsubscribe = subscribeOverlayOpen(() => close(false));
        document.addEventListener('pointerdown', outside, true);
        document.addEventListener('focusin', outside);
        document.addEventListener('keydown', escape, true);
        window.visualViewport?.addEventListener('resize', position);
        window.visualViewport?.addEventListener('scroll', position);
        window.addEventListener('resize', position);
        window.addEventListener('scroll', position, true);
        content.querySelector('button[aria-pressed="true"]')?.focus({ preventScroll: true });
    }
    function choice(value, label, compact) {
        const btn = button(compact ? 'lk-date-range__preset' : 'lk-segmented__item', label, () => {
            if (value === 'custom') {
                if (trigger === btn)
                    return close(true);
                show(compact ? mobile : btn, customPicker(options, () => close(true)), '自定义时间');
            }
            else {
                close(true);
                if (value !== options.value)
                    options.onChange({ preset: value });
            }
        });
        btn.dataset.range = value;
        btn.setAttribute('aria-pressed', String(value === options.value));
        if (value === options.value)
            btn.classList.add('is-active');
        if (value === 'custom') {
            btn.setAttribute('aria-haspopup', 'dialog');
            btn.setAttribute('aria-expanded', 'false');
        }
        return btn;
    }
    const groups = options.groups.filter(group => group.length);
    const selected = groups.flat().find(item => item.value === options.value);
    const mobile = button('lk-select lk-log-range__mobile', selected?.label ?? '选择范围', () => {
        if (trigger === mobile)
            return close(true);
        const picker = element('div', 'lk-date-range__panel lk-log-range__groups');
        for (const group of groups) {
            const row = element('div', 'lk-log-range__row');
            row.append(...group.map(item => choice(item.value, item.label, true)));
            picker.append(row);
        }
        show(mobile, picker, '日志时间范围选项');
    });
    mobile.append(caret('down'));
    mobile.setAttribute('aria-label', '日志时间范围，' + mobile.textContent);
    mobile.setAttribute('aria-haspopup', 'dialog');
    mobile.setAttribute('aria-expanded', 'false');
    for (const [index, group] of groups.entries()) {
        if (index)
            desktop.append(element('span', 'lk-segmented__divider'));
        desktop.append(...group.map(item => choice(item.value, item.label, false)));
    }
    const root = element('div', 'lk-log-range');
    root.append(desktop, mobile);
    host.replaceChildren(root);
    return () => {
        close(false);
        root.remove();
    };
}
