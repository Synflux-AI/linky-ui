import { defineComponent, h, ref } from 'vue';
import { isImeComposing } from '../core/overlayStack.js';
import { LkButton } from './LkButton.js';
import { renderChevronLeftIcon, renderChevronRightIcon } from './_icons.js';
function normalizePageSizeOptions(options, current) {
    if (!options || options.length === 0)
        return [];
    const set = new Set();
    for (const val of options) {
        if (Number.isFinite(val) && val > 0)
            set.add(Math.floor(val));
    }
    if (set.size === 0)
        return [];
    set.add(current);
    return Array.from(set).sort((a, b) => a - b);
}
export const LkPagination = defineComponent({
    name: 'LkPagination',
    props: {
        page: { type: Number, required: true },
        pageSize: { type: Number, required: true },
        total: { type: Number, default: undefined },
        totalPages: { type: Number, default: undefined },
        hasNext: { type: Boolean, default: undefined },
        showTotal: { type: Boolean, default: true },
        showPageSize: { type: Boolean, default: false },
        pageSizeOptions: { type: Array, default: undefined },
        showJump: { type: Boolean, default: false },
        jumpOnBlur: { type: Boolean, default: false },
        prevLabel: { type: String, default: undefined },
        nextLabel: { type: String, default: undefined },
        testIdPrefix: { type: String, default: undefined },
    },
    emits: {
        'update:page': (_page) => true,
        'update:pageSize': (_pageSize) => true,
    },
    slots: Object,
    setup(props, { emit, slots }) {
        const jumpInput = ref('');
        return () => {
            const hasTotal = props.total !== undefined;
            const hasTotalPagesProp = !hasTotal && props.totalPages !== undefined;
            const safeTotal = hasTotal && Number.isFinite(props.total) && props.total > 0 ? Math.floor(props.total) : 0;
            const safePageSize = Number.isFinite(props.pageSize) ? Math.max(1, Math.floor(props.pageSize)) : 1;
            const totalPages = hasTotal
                ? Math.max(1, Math.ceil(safeTotal / safePageSize))
                : hasTotalPagesProp
                    ? (Number.isFinite(props.totalPages) && props.totalPages > 0 ? Math.floor(props.totalPages) : 1)
                    : undefined;
            const hasKnownPages = totalPages !== undefined;
            const rawPage = Number.isFinite(props.page) ? Math.floor(props.page) : 1;
            const currentPage = hasKnownPages ? Math.min(Math.max(1, rawPage), totalPages) : Math.max(1, rawPage);
            const canPrev = currentPage > 1;
            const canNext = hasKnownPages ? currentPage < totalPages : (props.hasNext ?? true);
            const sizeOptions = props.showPageSize ? normalizePageSizeOptions(props.pageSizeOptions, safePageSize) : [];
            const jumpDisabled = hasKnownPages ? totalPages <= 1 : (!canPrev && !canNext);
            const testId = (suffix) => props.testIdPrefix
                ? (suffix ? `${props.testIdPrefix}-${suffix}` : props.testIdPrefix)
                : undefined;
            const submitJump = () => {
                if (jumpDisabled)
                    return;
                const raw = jumpInput.value.trim();
                if (!/^\d+$/.test(raw))
                    return;
                const parsed = Number.parseInt(raw, 10);
                if (!Number.isSafeInteger(parsed))
                    return;
                const target = hasKnownPages ? Math.min(Math.max(1, parsed), totalPages) : Math.max(1, parsed);
                jumpInput.value = '';
                if (target !== currentPage)
                    emit('update:page', target);
            };
            const prevText = props.prevLabel || undefined;
            const nextText = props.nextLabel || undefined;
            const pageSizeNode = props.showPageSize
                ? (sizeOptions.length > 0
                    ? h('select', {
                        class: 'lk-pagination__size-select',
                        'aria-label': '每页条数',
                        'data-test': testId('page-size'),
                        value: String(safePageSize),
                        onChange: (e) => {
                            const next = Number.parseInt(e.target.value, 10);
                            if (Number.isFinite(next) && next > 0 && next !== safePageSize)
                                emit('update:pageSize', next);
                        },
                    }, sizeOptions.map((opt) => h('option', { key: opt, value: String(opt), selected: opt === safePageSize }, `${opt} 条/页`)))
                    : h('span', { class: 'lk-pagination__page-size', 'data-test': testId('page-size') }, `每页 ${safePageSize} 条`))
                : null;
            return h('nav', {
                class: 'lk-pagination',
                'aria-label': '分页',
                'data-test': testId(),
            }, [
                h('div', { class: 'lk-pagination__info', 'data-test': testId('info') }, slots.summary
                    ? [
                        slots.summary({
                            page: currentPage,
                            totalPages,
                            pageSize: safePageSize,
                            total: hasTotal ? safeTotal : undefined,
                        }),
                        pageSizeNode,
                    ]
                    : [
                        hasTotal && props.showTotal
                            ? h('span', { 'data-test': testId('total') }, `共 ${safeTotal} 条`)
                            : null,
                        pageSizeNode,
                        h('span', { 'data-test': testId('page') }, hasKnownPages ? `第 ${currentPage} / ${totalPages} 页` : `第 ${currentPage} 页`),
                    ]),
                h('div', { class: 'lk-pagination__actions' }, [
                    h(LkButton, {
                        variant: 'secondary',
                        size: 'sm',
                        icon: !prevText,
                        disabled: !canPrev,
                        'aria-label': prevText ?? '上一页',
                        'data-test': testId('prev'),
                        onClick: () => { if (canPrev)
                            emit('update:page', currentPage - 1); },
                    }, () => prevText ? [renderChevronLeftIcon(14), prevText] : renderChevronLeftIcon(14)),
                    h(LkButton, {
                        variant: 'secondary',
                        size: 'sm',
                        icon: !nextText,
                        disabled: !canNext,
                        'aria-label': nextText ?? '下一页',
                        'data-test': testId('next'),
                        onClick: () => { if (canNext)
                            emit('update:page', currentPage + 1); },
                    }, () => nextText ? [nextText, renderChevronRightIcon(14)] : renderChevronRightIcon(14)),
                    props.showJump
                        ? h('div', { class: 'lk-pagination__jump' }, [
                            h('input', {
                                type: 'text',
                                inputmode: 'numeric',
                                autocomplete: 'off',
                                class: 'lk-input lk-pagination__jump-input',
                                'aria-label': '跳转到指定页',
                                'data-test': testId('jump-input'),
                                disabled: jumpDisabled,
                                value: jumpInput.value,
                                onInput: (e) => { jumpInput.value = e.target.value; },
                                onBlur: () => { if (props.jumpOnBlur)
                                    submitJump(); },
                                onKeydown: (e) => {
                                    if (isImeComposing(e))
                                        return;
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        submitJump();
                                    }
                                },
                            }),
                            h(LkButton, {
                                variant: 'secondary',
                                size: 'sm',
                                disabled: jumpDisabled,
                                'data-test': testId('jump-btn'),
                                onClick: submitJump,
                            }, () => '跳转'),
                        ])
                        : null,
                ]),
            ]);
        };
    },
});
