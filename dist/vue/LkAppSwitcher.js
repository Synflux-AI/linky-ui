import { computed, defineComponent, h, mergeProps, nextTick, ref, watch } from 'vue';
import { createAppSwitcherLoader, filterAppSwitcherCatalog, isAppSwitcherIconBare, moveAppSwitcherIndex, normalizeAppSwitcherCatalog, resolveCurrentAppId, sanitizeAppSwitcherIcon, sanitizeAppSwitcherUrl, } from '../core/appSwitcher.js';
import { getNonCredentialInputAttrs } from '../core/form.js';
import { isImeComposing } from '../core/overlayStack.js';
import { LkButton } from './LkButton.js';
import { renderAppGridIcon, renderCloseIcon, renderExternalLinkIcon, renderSearchIcon } from './_icons.js';
import { maybeTeleport } from './_overlay.js';
import { nextPopoverId, resolveElement, splitHostAttrs, usePopover } from './_popover.js';
function renderSvgNodeVNode(node) {
    return h(node.tag, { ...node.attrs }, node.children?.map(renderSvgNodeVNode));
}
function renderFallbackAppIcon() {
    return h('svg', {
        class: 'lk-icon',
        viewBox: '0 0 16 16',
        width: 16,
        height: 16,
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': 1.4,
        'stroke-linejoin': 'round',
        'aria-hidden': 'true',
    }, [
        h('rect', { x: 2.5, y: 2.5, width: 4.5, height: 4.5, rx: 1 }),
        h('rect', { x: 9, y: 2.5, width: 4.5, height: 4.5, rx: 1 }),
        h('rect', { x: 2.5, y: 9, width: 4.5, height: 4.5, rx: 1 }),
        h('rect', { x: 9, y: 9, width: 4.5, height: 4.5, rx: 1 }),
    ]);
}
function renderIconSpecVNode(spec, size) {
    if (!spec)
        return renderFallbackAppIcon();
    return h('svg', {
        class: 'lk-icon',
        viewBox: spec.viewBox,
        width: size,
        height: size,
        fill: spec.fill ?? 'none',
        ...(spec.stroke !== undefined ? { stroke: spec.stroke } : {}),
        ...(spec.strokeWidth !== undefined ? { 'stroke-width': spec.strokeWidth } : {}),
        ...(spec.strokeLinecap !== undefined ? { 'stroke-linecap': spec.strokeLinecap } : {}),
        ...(spec.strokeLinejoin !== undefined ? { 'stroke-linejoin': spec.strokeLinejoin } : {}),
        'aria-hidden': 'true',
    }, spec.elements.map(renderSvgNodeVNode));
}
function isPlainClick(event) {
    return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}
export const LkAppSwitcher = defineComponent({
    name: 'LkAppSwitcher',
    inheritAttrs: false,
    props: {
        catalog: { type: Object, default: undefined },
        endpoint: { type: String, default: undefined },
        loadCatalog: { type: Function, default: undefined },
        currentAppId: { type: String, default: undefined },
        currentUrl: { type: String, default: undefined },
        portalUrl: { type: String, default: undefined },
        portalLabel: { type: String, default: undefined },
        label: { type: String, default: '切换系统' },
        searchPlaceholder: { type: String, default: '搜索应用...' },
        placement: { type: String, default: 'bottom-start' },
        searchable: { type: Boolean, default: true },
        teleportTo: { type: [String, Boolean], default: 'body' },
    },
    emits: {
        select: (_item) => true,
        'open-change': (_open) => true,
    },
    setup(props, { attrs, emit, slots }) {
        const panelId = nextPopoverId('app-switcher');
        const open = ref(false);
        const query = ref('');
        const activeIndex = ref(-1);
        const loading = ref(false);
        const errorText = ref('');
        const loadedCatalog = ref(null);
        const triggerRef = ref(null);
        const panelRef = ref(null);
        const scrimRef = ref(null);
        const searchRef = ref(null);
        let loadSeq = 0;
        let loaderEndpoint;
        let cachedLoader = null;
        const setTriggerRef = (el) => { triggerRef.value = resolveElement(el); };
        const setPanelRef = (el) => {
            const resolved = resolveElement(el);
            if (resolved !== panelRef.value)
                panelRef.value = resolved;
        };
        const setScrimRef = (el) => {
            const resolved = resolveElement(el);
            if (resolved !== scrimRef.value)
                scrimRef.value = resolved;
        };
        const setSearchRef = (el) => {
            searchRef.value = resolveElement(el);
        };
        const activeCatalog = computed(() => {
            if (props.catalog)
                return normalizeAppSwitcherCatalog(props.catalog);
            return loadedCatalog.value;
        });
        const filtered = computed(() => {
            return filterAppSwitcherCatalog(activeCatalog.value ?? { groups: [], items: [] }, query.value);
        });
        const resolvedCurrentId = computed(() => {
            const items = activeCatalog.value?.items ?? [];
            const currentUrl = props.currentUrl ?? (typeof window !== 'undefined' ? window.location.href : undefined);
            return resolveCurrentAppId(items, currentUrl, props.currentAppId);
        });
        const resolvedPortalUrl = computed(() => sanitizeAppSwitcherUrl(props.portalUrl ?? activeCatalog.value?.portalUrl));
        const resolvedPortalLabel = computed(() => (props.portalLabel ?? activeCatalog.value?.portalLabel ?? '全部应用门户').trim() || '全部应用门户');
        const close = (shouldRestoreFocus = false) => {
            if (!open.value)
                return;
            open.value = false;
            query.value = '';
            activeIndex.value = -1;
            emit('open-change', false);
            if (shouldRestoreFocus)
                restoreFocus();
        };
        const { panelStyle, updatePosition, restoreFocus } = usePopover({
            open,
            triggerRef,
            panelRef,
            ignoreRefs: [scrimRef],
            maxHeight: 520,
            placement: () => props.placement,
            matchWidth: false,
            onClose: () => {
                if (!open.value)
                    return;
                open.value = false;
                query.value = '';
                activeIndex.value = -1;
                emit('open-change', false);
            },
        });
        const getLoader = () => {
            if (props.loadCatalog)
                return props.loadCatalog;
            if (!props.endpoint)
                return null;
            if (loaderEndpoint !== props.endpoint) {
                loaderEndpoint = props.endpoint;
                cachedLoader = createAppSwitcherLoader(props.endpoint);
            }
            return (opts) => cachedLoader.load(opts);
        };
        const fetchCatalog = async (force) => {
            const loaderFn = getLoader();
            if (!loaderFn)
                return;
            if (!force && activeCatalog.value)
                return;
            const seq = ++loadSeq;
            loading.value = true;
            errorText.value = '';
            try {
                const next = await loaderFn({ force });
                if (seq !== loadSeq)
                    return;
                loadedCatalog.value = normalizeAppSwitcherCatalog(next);
                loading.value = false;
                errorText.value = '';
            }
            catch {
                if (seq !== loadSeq)
                    return;
                loading.value = false;
                errorText.value = '应用列表加载失败';
            }
            void nextTick(() => updatePosition());
        };
        const toggle = () => {
            if (open.value) {
                close(true);
                return;
            }
            open.value = true;
            activeIndex.value = -1;
            emit('open-change', true);
            if (!activeCatalog.value && (props.loadCatalog || props.endpoint)) {
                void fetchCatalog(false);
            }
            void nextTick(() => {
                if (props.searchable && searchRef.value)
                    searchRef.value.focus({ preventScroll: true });
                else
                    panelRef.value?.focus({ preventScroll: true });
            });
        };
        watch(() => props.endpoint, () => {
            loadSeq += 1;
            loadedCatalog.value = null;
            loaderEndpoint = undefined;
            cachedLoader = null;
            errorText.value = '';
            loading.value = false;
            if (open.value && !props.catalog && (props.loadCatalog || props.endpoint)) {
                void fetchCatalog(true);
            }
        });
        watch(() => filtered.value.totalCount, (len) => {
            if (activeIndex.value >= len)
                activeIndex.value = -1;
            if (open.value)
                void nextTick(() => updatePosition());
        });
        const syncActiveItem = (moveFocus) => {
            if (activeIndex.value < 0)
                return;
            const el = panelRef.value?.querySelectorAll('.lk-app-switcher__item')[activeIndex.value];
            if (el && typeof el.scrollIntoView === 'function')
                el.scrollIntoView({ block: 'nearest' });
            if (moveFocus && el && typeof el.focus === 'function')
                el.focus({ preventScroll: true });
        };
        const onKeydown = (e) => {
            if (isImeComposing(e))
                return;
            const total = filtered.value.totalCount;
            if (total === 0)
                return;
            const inSearch = props.searchable && searchRef.value !== null && e.target === searchRef.value;
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                activeIndex.value = moveAppSwitcherIndex(total, activeIndex.value, 'next');
                void nextTick(() => syncActiveItem(!inSearch));
            }
            else if (e.key === 'ArrowUp') {
                e.preventDefault();
                activeIndex.value = moveAppSwitcherIndex(total, activeIndex.value, 'prev');
                void nextTick(() => syncActiveItem(!inSearch));
            }
            else if (!inSearch && e.key === 'ArrowRight') {
                e.preventDefault();
                activeIndex.value = moveAppSwitcherIndex(total, activeIndex.value, 'next');
                void nextTick(() => syncActiveItem(true));
            }
            else if (!inSearch && e.key === 'ArrowLeft') {
                e.preventDefault();
                activeIndex.value = moveAppSwitcherIndex(total, activeIndex.value, 'prev');
                void nextTick(() => syncActiveItem(true));
            }
            else if (!inSearch && e.key === 'Home') {
                e.preventDefault();
                activeIndex.value = moveAppSwitcherIndex(total, activeIndex.value, 'first');
                void nextTick(() => syncActiveItem(true));
            }
            else if (!inSearch && e.key === 'End') {
                e.preventDefault();
                activeIndex.value = moveAppSwitcherIndex(total, activeIndex.value, 'last');
                void nextTick(() => syncActiveItem(true));
            }
            else if (e.key === 'Enter' && (inSearch || e.target === panelRef.value) && activeIndex.value >= 0) {
                const targetEl = panelRef.value?.querySelectorAll('.lk-app-switcher__item')[activeIndex.value];
                if (targetEl) {
                    e.preventDefault();
                    targetEl.click();
                }
            }
        };
        const onItemClick = (item, isCurrent, event) => {
            emit('select', item);
            if (isCurrent && isPlainClick(event)) {
                event.preventDefault();
                close(true);
                return;
            }
            close(false);
        };
        return () => {
            const { hostAttrs, triggerAttrs } = splitHostAttrs(attrs);
            const trigger = slots.trigger
                ? h('span', mergeProps(triggerAttrs, { ref: setTriggerRef, class: 'lk-app-switcher__trigger-wrap' }), slots.trigger({ open: open.value, toggle }))
                : h(LkButton, mergeProps(triggerAttrs, {
                    ref: setTriggerRef,
                    icon: true,
                    size: 'sm',
                    variant: 'ghost',
                    class: 'lk-app-switcher__trigger',
                    ...(triggerAttrs['aria-label'] == null ? { 'aria-label': props.label } : {}),
                    'aria-haspopup': 'dialog',
                    'aria-expanded': String(open.value),
                    'aria-controls': open.value ? panelId : undefined,
                    onClick: toggle,
                }), () => renderAppGridIcon(16));
            let overlayNodes = null;
            if (open.value) {
                const z = Number(panelStyle.value.zIndex ?? 60);
                const scrim = h('div', {
                    key: `${panelId}-scrim`,
                    ref: setScrimRef,
                    class: 'lk-backdrop lk-app-switcher__scrim',
                    'aria-hidden': 'true',
                    style: { zIndex: String(z - 1) },
                    onClick: (event) => {
                        event.stopPropagation();
                        close(true);
                    },
                });
                let bodyContent;
                if (loading.value && !activeCatalog.value) {
                    bodyContent = [h('div', { class: 'lk-app-switcher__state', role: 'status' }, [
                            h('span', { class: 'lk-spinner', 'aria-hidden': 'true' }),
                            h('span', '正在加载应用列表...'),
                        ])];
                }
                else if (errorText.value && !activeCatalog.value) {
                    bodyContent = [h('div', { class: 'lk-app-switcher__state', role: 'alert' }, [
                            h('span', errorText.value),
                            h(LkButton, { variant: 'secondary', size: 'sm', onClick: () => { void fetchCatalog(true); } }, () => '重试'),
                        ])];
                }
                else if (filtered.value.totalCount === 0) {
                    const isFiltered = query.value.trim().length > 0;
                    bodyContent = [h('div', { class: 'lk-app-switcher__state' }, [
                            h('span', isFiltered ? '未找到匹配的应用' : '暂无可用应用'),
                            isFiltered
                                ? h(LkButton, {
                                    variant: 'secondary',
                                    size: 'sm',
                                    onClick: () => {
                                        query.value = '';
                                        activeIndex.value = -1;
                                        void nextTick(() => searchRef.value?.focus({ preventScroll: true }));
                                    },
                                }, () => '清空搜索')
                                : null,
                        ])];
                }
                else {
                    let runningIdx = 0;
                    bodyContent = filtered.value.groups.map((groupEntry) => h('section', {
                        key: groupEntry.group.id,
                        class: 'lk-app-switcher__group',
                    }, [
                        h('div', { class: 'lk-app-switcher__group-title' }, groupEntry.group.title),
                        h('div', { class: 'lk-app-switcher__grid' }, groupEntry.items.map((item) => {
                            const itemIdx = runningIdx++;
                            const isCurrent = item.id === resolvedCurrentId.value;
                            const hasIconSlot = Boolean(slots.icon);
                            const spec = hasIconSlot ? undefined : sanitizeAppSwitcherIcon(item.icon);
                            const bare = hasIconSlot ? item.icon?.framed === false : isAppSwitcherIconBare(spec);
                            return h('a', {
                                key: item.id,
                                href: item.url,
                                'data-app-id': item.id,
                                target: item.openInNewTab ? '_blank' : undefined,
                                rel: item.openInNewTab ? 'noopener noreferrer' : undefined,
                                'aria-current': isCurrent ? 'page' : undefined,
                                class: [
                                    'lk-app-switcher__item',
                                    isCurrent && 'lk-app-switcher__item--current',
                                    itemIdx === activeIndex.value && 'lk-app-switcher__item--active',
                                ],
                                onMouseenter: () => { activeIndex.value = itemIdx; },
                                onFocus: () => { activeIndex.value = itemIdx; },
                                onClick: (event) => onItemClick(item, isCurrent, event),
                            }, [
                                h('span', { class: ['lk-app-switcher__item-icon', bare && 'lk-app-switcher__item-icon--bare'], 'aria-hidden': 'true' }, hasIconSlot ? slots.icon({ item }) : [renderIconSpecVNode(spec, bare ? 26 : 18)]),
                                h('span', { class: 'lk-app-switcher__item-text' }, [
                                    h('span', { class: 'lk-app-switcher__item-name' }, item.shortName ?? item.name),
                                    item.host ? h('span', { class: 'lk-app-switcher__item-host' }, item.host) : null,
                                ]),
                                item.openInNewTab ? renderExternalLinkIcon(12, 'lk-app-switcher__item-ext') : null,
                            ]);
                        })),
                    ]));
                }
                const panel = h('div', {
                    key: panelId,
                    ref: setPanelRef,
                    id: panelId,
                    role: 'dialog',
                    tabindex: -1,
                    'aria-label': props.label,
                    class: 'lk-popover lk-app-switcher__panel',
                    style: panelStyle.value,
                    onKeydown,
                }, [
                    props.searchable
                        ? h('div', { class: 'lk-app-switcher__search' }, [
                            renderSearchIcon(14, 'lk-app-switcher__search-icon'),
                            h('input', {
                                ...getNonCredentialInputAttrs(),
                                ref: setSearchRef,
                                type: 'text',
                                class: 'lk-input lk-input--full lk-app-switcher__search-input',
                                value: query.value,
                                placeholder: props.searchPlaceholder,
                                'aria-label': props.searchPlaceholder,
                                onInput: (event) => {
                                    query.value = event.target.value;
                                    activeIndex.value = -1;
                                },
                            }),
                            query.value.trim().length > 0
                                ? h('button', {
                                    type: 'button',
                                    class: 'lk-app-switcher__search-clear',
                                    'aria-label': '清空搜索',
                                    onClick: () => {
                                        query.value = '';
                                        activeIndex.value = -1;
                                        void nextTick(() => searchRef.value?.focus({ preventScroll: true }));
                                    },
                                }, [renderCloseIcon(12)])
                                : null,
                        ])
                        : null,
                    h('div', { class: 'lk-app-switcher__body' }, bodyContent),
                    resolvedPortalUrl.value
                        ? h('div', { class: 'lk-app-switcher__footer' }, [
                            h('a', {
                                class: 'lk-app-switcher__footer-link',
                                href: resolvedPortalUrl.value,
                                onClick: () => close(false),
                            }, [h('span', resolvedPortalLabel.value), renderExternalLinkIcon(12)]),
                        ])
                        : null,
                ]);
                overlayNodes = maybeTeleport(props.teleportTo, [scrim, panel]);
            }
            return h('span', mergeProps(hostAttrs, { class: 'lk-app-switcher-host' }), [trigger, overlayNodes]);
        };
    },
});
