import { computed, defineComponent, h, onBeforeUnmount, ref, watch } from 'vue';
import { renderRefreshIcon } from './_icons.js';
export const LkRefreshButton = defineComponent({
    name: 'LkRefreshButton',
    props: {
        loading: { type: Boolean, default: false },
        task: { type: Function, default: undefined },
        label: { type: String, default: '刷新' },
        iconOnly: { type: Boolean, default: false },
        size: { type: String, default: 'md' },
        variant: { type: String, default: 'secondary' },
        disabled: { type: Boolean, default: false },
    },
    emits: {
        refresh: () => true,
        error: (_err) => true,
        'busy-change': (_busy) => true,
    },
    expose: ['busy'],
    setup(props, { emit }) {
        const running = ref(false);
        const busy = computed(() => props.loading || running.value);
        let unmounted = false;
        watch(busy, (next, prev) => {
            if (!unmounted && next !== prev)
                emit('busy-change', next);
        }, { flush: 'sync' });
        onBeforeUnmount(() => {
            unmounted = true;
        });
        const onClick = async () => {
            if (props.disabled || busy.value)
                return;
            running.value = true;
            emit('refresh');
            try {
                if (props.task)
                    await props.task();
            }
            catch (err) {
                if (!unmounted)
                    emit('error', err);
            }
            finally {
                if (!unmounted)
                    running.value = false;
            }
        };
        const renderView = () => {
            const isBusy = busy.value;
            const iconSize = props.size === 'sm' ? 12 : 14;
            return h('button', {
                type: 'button',
                disabled: props.disabled || isBusy,
                'aria-busy': isBusy ? 'true' : undefined,
                'aria-label': props.label,
                class: [
                    'lk-btn',
                    `lk-btn--${props.variant}`,
                    props.size === 'sm' && 'lk-btn--sm',
                    props.iconOnly && 'lk-btn--icon',
                    'lk-refresh-btn',
                ],
                onClick,
            }, props.iconOnly
                ? [renderRefreshIcon(iconSize, isBusy ? 'lk-icon--spin' : undefined)]
                : [
                    renderRefreshIcon(iconSize, isBusy ? 'lk-icon--spin' : undefined),
                    h('span', { class: 'lk-refresh-btn__label' }, props.label),
                ]);
        };
        return { busy, renderView };
    },
    render() {
        return this.renderView();
    },
});
