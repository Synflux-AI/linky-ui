import { defineComponent, h, mergeProps, onBeforeUnmount, ref } from 'vue';
import { copyText } from '../core/clipboard.js';
import { LkButton } from './LkButton.js';
import { renderCheckIcon, renderCopyIcon } from './_icons.js';
export const LkCopyButton = defineComponent({
    name: 'LkCopyButton',
    inheritAttrs: false,
    props: {
        text: { type: String, required: true },
        label: { type: String, default: undefined },
        copiedLabel: { type: String, default: '已复制' },
        resetMs: { type: Number, default: 1800 },
        variant: { type: String, default: undefined },
        size: { type: String, default: 'md' },
        icon: { type: Boolean, default: false },
        disabled: { type: Boolean, default: false },
    },
    emits: {
        copied: (_text) => true,
        error: () => true,
    },
    slots: Object,
    setup(props, { attrs, emit, slots }) {
        const copied = ref(false);
        let timer = null;
        let seq = 0;
        let unmounted = false;
        const clearResetTimer = () => {
            if (timer !== null) {
                globalThis.clearTimeout(timer);
                timer = null;
            }
        };
        onBeforeUnmount(() => {
            unmounted = true;
            seq += 1;
            clearResetTimer();
        });
        const handleClick = async () => {
            if (props.disabled)
                return;
            const currentSeq = ++seq;
            const targetText = props.text;
            clearResetTimer();
            const ok = await copyText(targetText);
            if (unmounted || currentSeq !== seq)
                return;
            if (ok) {
                copied.value = true;
                emit('copied', targetText);
                if (unmounted || currentSeq !== seq)
                    return;
                const delay = Number.isFinite(props.resetMs) ? Math.max(0, props.resetMs) : 1800;
                if (delay > 0) {
                    timer = globalThis.setTimeout(() => {
                        timer = null;
                        if (!unmounted && currentSeq === seq)
                            copied.value = false;
                    }, delay);
                }
            }
            else {
                copied.value = false;
                emit('error');
            }
        };
        return () => h(LkButton, mergeProps(attrs, {
            variant: props.variant,
            size: props.size,
            icon: props.icon,
            disabled: props.disabled,
            ...(props.icon
                ? { 'aria-label': copied.value ? props.copiedLabel : (attrs['aria-label'] ?? props.label ?? '复制') }
                : {}),
            onClick: handleClick,
        }), () => props.icon
            ? [copied.value ? renderCheckIcon(14) : renderCopyIcon(14)]
            : [
                copied.value ? renderCheckIcon(14) : renderCopyIcon(14),
                copied.value
                    ? (slots.copied ? slots.copied() : props.copiedLabel)
                    : (slots.default ? slots.default() : (props.label ?? '复制')),
            ]);
    },
});
