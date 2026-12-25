import { computed, defineComponent, h, mergeProps, reactive, ref, watch, } from 'vue';
import { formatBusinessDate } from '../core/businessTime.js';
import { WEEKDAY_LABELS, buildMonthGrid, pickRangeDate, } from '../core/calendar.js';
import { TIME_RANGE_PRESET_LABELS, resolveTimeRange, validateDateRange, } from '../core/timeRange.js';
import { renderCalendarIcon, renderChevronLeftIcon, renderChevronRightIcon } from './_icons.js';
import { maybeTeleport } from './_overlay.js';
import { nextPopoverId, resolveElement, splitHostAttrs, usePopover } from './_popover.js';
function parseYearMonth(dateKey, fallbackMs) {
    const source = /^\d{4}-\d{2}/.test(dateKey) ? dateKey : formatBusinessDate(fallbackMs);
    const year = Number(source.slice(0, 4));
    const month = Number(source.slice(5, 7));
    if (Number.isFinite(year) && Number.isFinite(month) && month >= 1 && month <= 12) {
        return { year, month };
    }
    const now = new Date(fallbackMs);
    return { year: now.getUTCFullYear(), month: now.getUTCMonth() + 1 };
}
export const LkDateRangePopover = defineComponent({
    name: 'LkDateRangePopover',
    inheritAttrs: false,
    props: {
        modelValue: { type: Object, default: undefined },
        open: { type: Boolean, default: undefined },
        presets: { type: Array, default: undefined },
        minDate: { type: String, default: undefined },
        maxDate: { type: String, default: undefined },
        maxDays: { type: Number, default: undefined },
        allowFuture: { type: Boolean, default: false },
        placeholder: { type: String, default: '选择日期范围' },
        timezoneLabel: { type: String, default: 'UTC+8' },
        applyLabel: { type: String, default: '应用' },
        cancelLabel: { type: String, default: '取消' },
        placement: { type: String, default: 'bottom-end' },
        disabled: { type: Boolean, default: false },
        teleportTo: { type: [String, Boolean], default: 'body' },
        nowMs: { type: Number, default: undefined },
    },
    emits: {
        'update:modelValue': (_value) => true,
        'update:open': (_value) => true,
        apply: (_value) => true,
        cancel: () => true,
    },
    slots: Object,
    setup(props, { attrs, emit, slots }) {
        const panelId = nextPopoverId('date-range');
        const internalOpen = ref(false);
        const isOpen = computed(() => props.open ?? internalOpen.value);
        const triggerRef = ref(null);
        const panelRef = ref(null);
        const setTriggerRef = (el) => { triggerRef.value = resolveElement(el); };
        const setPanelRef = (el) => {
            const resolved = resolveElement(el);
            if (resolved !== panelRef.value)
                panelRef.value = resolved;
        };
        const activeSlot = ref('start');
        const draft = reactive({ start: '', end: '' });
        const activePreset = ref('');
        const viewYear = ref(2026);
        const viewMonth = ref(1);
        const currentNowMs = () => props.nowMs ?? Date.now();
        const todayKey = computed(() => formatBusinessDate(currentNowMs()));
        const effectiveMaxDate = computed(() => {
            if (props.allowFuture)
                return props.maxDate;
            if (!props.maxDate)
                return todayKey.value;
            return props.maxDate < todayKey.value ? props.maxDate : todayKey.value;
        });
        const initDraft = () => {
            const nowMs = currentNowMs();
            const today = formatBusinessDate(nowMs);
            draft.start = props.modelValue?.start || today;
            draft.end = props.modelValue?.end || today;
            activeSlot.value = 'start';
            activePreset.value = '';
            const ym = parseYearMonth(draft.start, nowMs);
            viewYear.value = ym.year;
            viewMonth.value = ym.month;
        };
        initDraft();
        const setOpen = (next) => {
            if (props.open === undefined)
                internalOpen.value = next;
            emit('update:open', next);
        };
        const closeWithCancel = () => {
            if (!isOpen.value)
                return;
            setOpen(false);
            emit('cancel');
        };
        const { panelStyle, restoreFocus } = usePopover({
            open: isOpen,
            triggerRef,
            panelRef,
            placement: () => props.placement,
            onClose: closeWithCancel,
        });
        watch(isOpen, (next, prev) => {
            if (next && !prev)
                initDraft();
        }, { flush: 'sync' });
        watch(() => props.disabled, (isDisabled) => {
            if (isDisabled && isOpen.value)
                closeWithCancel();
        });
        const toggle = () => {
            if (props.disabled)
                return;
            if (isOpen.value)
                closeWithCancel();
            else
                setOpen(true);
        };
        const chooseSlot = (slot) => {
            activeSlot.value = slot;
            const ym = parseYearMonth(slot === 'start' ? draft.start : draft.end, currentNowMs());
            viewYear.value = ym.year;
            viewMonth.value = ym.month;
        };
        const shiftMonth = (delta) => {
            const idx = viewYear.value * 12 + (viewMonth.value - 1) + delta;
            viewYear.value = Math.floor(idx / 12);
            viewMonth.value = (idx % 12) + 1;
        };
        const applyPreset = (preset) => {
            const resolved = resolveTimeRange(preset, { nowMs: currentNowMs() });
            draft.start = resolved.startDate;
            draft.end = resolved.endDate;
            activePreset.value = preset;
            activeSlot.value = 'start';
            const ym = parseYearMonth(resolved.startDate, currentNowMs());
            viewYear.value = ym.year;
            viewMonth.value = ym.month;
        };
        const onSelectDate = (date, disabled) => {
            if (disabled)
                return;
            const next = pickRangeDate(draft, date, activeSlot.value);
            draft.start = next.start;
            draft.end = next.end;
            activeSlot.value = next.nextSlot;
            activePreset.value = '';
        };
        const validation = computed(() => validateDateRange(draft, {
            maxDays: props.maxDays,
            minDate: props.minDate,
            maxDate: props.maxDate,
            allowFuture: props.allowFuture,
            nowMs: props.nowMs,
        }));
        const onApply = () => {
            if (!validation.value.valid)
                return;
            const value = { start: draft.start, end: draft.end };
            emit('update:modelValue', value);
            emit('apply', value);
            setOpen(false);
            restoreFocus();
        };
        const onCancelClick = () => {
            closeWithCancel();
            restoreFocus();
        };
        const triggerLabel = computed(() => {
            const start = props.modelValue?.start;
            const end = props.modelValue?.end;
            if (start && end)
                return `${start.slice(0, 10)} - ${end.slice(0, 10)}`;
            return props.placeholder;
        });
        const gridCells = computed(() => buildMonthGrid(viewYear.value, viewMonth.value, {
            today: todayKey.value,
            minDate: props.minDate,
            maxDate: effectiveMaxDate.value,
            rangeStart: draft.start,
            rangeEnd: draft.end,
        }));
        return () => {
            const { hostAttrs, triggerAttrs } = splitHostAttrs(attrs);
            const triggerNode = slots.trigger
                ? h('span', mergeProps(triggerAttrs, { ref: setTriggerRef, class: 'lk-date-range__trigger-wrap', style: { display: 'inline-flex' } }), [
                    slots.trigger({ open: isOpen.value, toggle, label: triggerLabel.value, disabled: props.disabled }),
                ])
                : h('button', mergeProps(triggerAttrs, {
                    ref: setTriggerRef,
                    type: 'button',
                    disabled: props.disabled,
                    'aria-haspopup': 'dialog',
                    'aria-expanded': String(isOpen.value),
                    'aria-controls': isOpen.value ? panelId : undefined,
                    class: 'lk-btn lk-btn--secondary lk-date-range__trigger',
                    onClick: toggle,
                }), [
                    renderCalendarIcon(14),
                    h('span', triggerLabel.value),
                ]);
            const v = validation.value;
            const panelNode = isOpen.value
                ? maybeTeleport(props.teleportTo, h('div', {
                    ref: setPanelRef,
                    id: panelId,
                    role: 'dialog',
                    'aria-label': '自定义日期范围',
                    tabindex: -1,
                    class: 'lk-date-range__panel',
                    style: panelStyle.value,
                }, [
                    h('div', { class: 'lk-date-range__header' }, [
                        h('p', { class: 'lk-date-range__title' }, '自定义日期范围'),
                        props.timezoneLabel ? h('span', { class: 'lk-date-range__tz' }, props.timezoneLabel) : null,
                    ]),
                    h('div', { class: 'lk-date-range__body' }, [
                        h('div', { class: 'lk-date-range__slots' }, [
                            h('div', { class: 'lk-date-range__slot' }, [
                                h('span', { class: 'lk-date-range__slot-label' }, '开始日期'),
                                h('button', {
                                    type: 'button',
                                    'aria-pressed': String(activeSlot.value === 'start'),
                                    'data-slot': 'start',
                                    class: ['lk-date-range__slot-btn', activeSlot.value === 'start' && 'is-active'],
                                    onClick: () => chooseSlot('start'),
                                }, draft.start.slice(0, 10) || '选择开始'),
                            ]),
                            h('div', { class: 'lk-date-range__slot' }, [
                                h('span', { class: 'lk-date-range__slot-label' }, '结束日期'),
                                h('button', {
                                    type: 'button',
                                    'aria-pressed': String(activeSlot.value === 'end'),
                                    'data-slot': 'end',
                                    class: ['lk-date-range__slot-btn', activeSlot.value === 'end' && 'is-active'],
                                    onClick: () => chooseSlot('end'),
                                }, draft.end.slice(0, 10) || '选择结束'),
                            ]),
                        ]),
                        props.presets && props.presets.length > 0
                            ? h('div', { class: 'lk-date-range__presets', role: 'group', 'aria-label': '快捷预设' }, props.presets.map((preset) => h('button', {
                                key: preset,
                                type: 'button',
                                'data-preset': preset,
                                class: ['lk-date-range__preset', activePreset.value === preset && 'is-active'],
                                onClick: () => applyPreset(preset),
                            }, TIME_RANGE_PRESET_LABELS[preset])))
                            : null,
                        h('div', { class: 'lk-date-range__nav' }, [
                            h('button', {
                                type: 'button',
                                class: 'lk-btn lk-btn--icon lk-btn--sm',
                                'aria-label': '上个月',
                                onClick: () => shiftMonth(-1),
                            }, [renderChevronLeftIcon(14)]),
                            h('span', { class: 'lk-date-range__month' }, `${viewYear.value} 年 ${viewMonth.value} 月`),
                            h('button', {
                                type: 'button',
                                class: 'lk-btn lk-btn--icon lk-btn--sm',
                                'aria-label': '下个月',
                                onClick: () => shiftMonth(1),
                            }, [renderChevronRightIcon(14)]),
                        ]),
                        h('div', { class: 'lk-date-range__weekdays', 'aria-hidden': 'true' }, WEEKDAY_LABELS.map((label) => h('span', { key: label }, label))),
                        h('div', { class: 'lk-date-range__grid', role: 'group', 'aria-label': `${viewYear.value} 年 ${viewMonth.value} 月` }, gridCells.value.map((cell) => h('button', {
                            key: cell.date,
                            type: 'button',
                            disabled: cell.disabled,
                            'data-date': cell.date,
                            'aria-pressed': String(cell.isStart || cell.isEnd),
                            class: [
                                'lk-date-range__cell',
                                !cell.inMonth && 'is-outside',
                                cell.isToday && 'is-today',
                                cell.inRange && 'is-in-range',
                                cell.isStart && 'is-start',
                                cell.isEnd && 'is-end',
                            ],
                            onClick: () => onSelectDate(cell.date, cell.disabled),
                        }, String(cell.day)))),
                        h('div', {
                            class: ['lk-date-range__summary', !v.valid && 'lk-date-range__summary--err'],
                            role: v.valid ? undefined : 'alert',
                        }, v.valid
                            ? [
                                h('span', `共 ${v.days} 天`),
                                props.maxDays ? h('span', `最长 ${props.maxDays} 天`) : null,
                            ]
                            : [h('span', v.message)]),
                    ]),
                    h('div', { class: 'lk-date-range__footer' }, [
                        h('button', {
                            type: 'button',
                            class: 'lk-btn lk-btn--ghost lk-btn--sm',
                            'data-action': 'cancel',
                            onClick: onCancelClick,
                        }, props.cancelLabel),
                        h('button', {
                            type: 'button',
                            disabled: !v.valid,
                            class: 'lk-btn lk-btn--primary lk-btn--sm',
                            'data-action': 'apply',
                            onClick: onApply,
                        }, props.applyLabel),
                    ]),
                ]))
                : null;
            return h('span', mergeProps(hostAttrs, { class: 'lk-date-range-host' }), [triggerNode, panelNode]);
        };
    },
});
