import { defineComponent, h, onBeforeMount, onBeforeUnmount, ref, watch } from 'vue';
import { formatVersionBannerText } from '../core/versionUpgrade.js';
import { renderCloseIcon, renderRefreshIcon } from './_icons.js';
export const LkVersionBanner = defineComponent({
    name: 'LkVersionBanner',
    props: {
        watcher: { type: Object, default: undefined },
        hasUpdate: { type: Boolean, default: false },
        latestVersion: { type: null, default: null },
        isAdmin: { type: Boolean, default: false },
        refreshLabel: { type: String, default: '立即刷新' },
        dismissible: { type: Boolean, default: true },
    },
    emits: { refresh: () => true, dismiss: () => true },
    setup(props, { emit }) {
        const watcherState = ref(props.watcher ? props.watcher.getState() : null);
        let unsubscribe = null;
        const bind = (watcher) => {
            unsubscribe?.();
            unsubscribe = null;
            watcherState.value = watcher ? watcher.getState() : null;
            if (watcher)
                unsubscribe = watcher.subscribe((next) => { watcherState.value = next; });
        };
        onBeforeMount(() => bind(props.watcher));
        watch(() => props.watcher, bind);
        onBeforeUnmount(() => { unsubscribe?.(); unsubscribe = null; });
        const onRefresh = () => { props.watcher?.reload(); emit('refresh'); };
        const onDismiss = () => { props.watcher?.dismiss(); emit('dismiss'); };
        return () => {
            const visible = props.watcher ? Boolean(watcherState.value?.hasUpdate && !watcherState.value.dismissed) : props.hasUpdate;
            if (!visible)
                return null;
            const latestVersion = props.watcher ? watcherState.value?.latestVersion : props.latestVersion;
            return h('div', { class: 'lk-version-bar', role: 'status', 'aria-live': 'polite' }, [
                h('p', { class: 'lk-version-bar__text' }, formatVersionBannerText({ isAdmin: props.isAdmin, latestVersion })),
                h('div', { class: 'lk-version-bar__actions' }, [
                    h('button', { type: 'button', class: 'lk-version-bar__action', onClick: onRefresh }, [renderRefreshIcon(), props.refreshLabel]),
                    props.dismissible
                        ? h('button', { type: 'button', class: 'lk-version-bar__dismiss', 'aria-label': '关闭更新提示', onClick: onDismiss }, [renderCloseIcon(12)])
                        : null,
                ]),
            ]);
        };
    },
});
