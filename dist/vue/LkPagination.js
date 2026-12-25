import { defineComponent, h } from 'vue';
import { LkButton } from './LkButton.js';
import { renderChevronLeftIcon, renderChevronRightIcon } from './_icons.js';
export const LkPagination = defineComponent({
    name: 'LkPagination',
    props: {
        page: { type: Number, required: true },
        pageSize: { type: Number, required: true },
        total: { type: Number, required: true },
        showTotal: { type: Boolean, default: true },
    },
    emits: { 'update:page': (_page) => true },
    setup(props, { emit }) {
        return () => {
            const safeTotal = Number.isFinite(props.total) && props.total > 0 ? Math.floor(props.total) : 0;
            const safePageSize = Number.isFinite(props.pageSize) && props.pageSize > 0 ? Math.floor(props.pageSize) : 1;
            const totalPages = Math.max(1, Math.ceil(safeTotal / safePageSize));
            const rawPage = Number.isFinite(props.page) ? Math.floor(props.page) : 1;
            const currentPage = Math.min(Math.max(1, rawPage), totalPages);
            const canPrev = currentPage > 1;
            const canNext = currentPage < totalPages;
            return h('nav', { class: 'lk-pagination', 'aria-label': '分页' }, [
                h('div', { class: 'lk-pagination__info' }, [
                    props.showTotal ? h('span', `共 ${safeTotal} 条`) : null,
                    h('span', `第 ${currentPage} / ${totalPages} 页`),
                ]),
                h('div', { class: 'lk-pagination__actions' }, [
                    h(LkButton, {
                        variant: 'secondary',
                        size: 'sm',
                        icon: true,
                        disabled: !canPrev,
                        'aria-label': '上一页',
                        onClick: () => { if (canPrev)
                            emit('update:page', currentPage - 1); },
                    }, () => renderChevronLeftIcon(14)),
                    h(LkButton, {
                        variant: 'secondary',
                        size: 'sm',
                        icon: true,
                        disabled: !canNext,
                        'aria-label': '下一页',
                        onClick: () => { if (canNext)
                            emit('update:page', currentPage + 1); },
                    }, () => renderChevronRightIcon(14)),
                ]),
            ]);
        };
    },
});
