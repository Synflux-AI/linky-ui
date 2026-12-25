import { defineComponent, h, onBeforeUnmount, ref } from 'vue';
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
    },
    setup(props, { emit }) {
        const running = ref(false);
        let unmounted = false;
        onBeforeUnmount(() => {
            unmounted = true;
        });
        const onClick = async () => {
            if (props.disabled || props.loading || running.value)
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
        return () => {
            const busy = props.loading || running.value;
            const iconSize = props.size === 'sm' ? 12 : 14;
            return h('button', {
                type: 'button',
                disabled: props.disabled || busy,
                'aria-busy': busy ? 'true' : undefined,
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
                ? [renderRefreshIcon(iconSize, busy ? 'lk-icon--spin' : undefined)]
                : [renderRefreshIcon(iconSize, busy ? 'lk-icon--spin' : undefined), props.label]);
        };
    },
});
