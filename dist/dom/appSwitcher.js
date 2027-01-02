import { createAppSwitcherLoader, filterAppSwitcherCatalog, isAppSwitcherIconBare, moveAppSwitcherIndex, normalizeAppSwitcherCatalog, resolveCurrentAppId, sanitizeAppSwitcherIcon, sanitizeAppSwitcherUrl, } from '../core/appSwitcher.js';
import { getNonCredentialInputAttrs } from '../core/form.js';
import { getFloatingZIndex, isImeComposing, subscribeOverlayOpen } from '../core/overlayStack.js';
import { computePopoverPosition, measureNaturalHeight } from '../core/position.js';
const SVG_NS = 'http://www.w3.org/2000/svg';
let switcherSeq = 0;
function el(tag, className, text = '') {
    const node = document.createElement(tag);
    node.className = className;
    if (text)
        node.textContent = text;
    return node;
}
function svgEl(tag, attrs) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [key, value] of Object.entries(attrs)) {
        node.setAttribute(key, String(value));
    }
    return node;
}
function appendSvgNodes(parent, nodes) {
    for (const node of nodes) {
        const child = svgEl(node.tag, node.attrs);
        if (node.children?.length)
            appendSvgNodes(child, node.children);
        parent.append(child);
    }
}
function createTriggerIcon() {
    const svg = svgEl('svg', {
        class: 'lk-icon',
        viewBox: '0 0 16 16',
        width: 16,
        height: 16,
        fill: 'currentColor',
        'aria-hidden': 'true',
    });
    for (const cy of [3.5, 8, 12.5]) {
        for (const cx of [3.5, 8, 12.5]) {
            svg.append(svgEl('circle', { cx, cy, r: 1.3 }));
        }
    }
    return svg;
}
function createSearchIcon() {
    const svg = svgEl('svg', {
        class: 'lk-icon lk-app-switcher__search-icon',
        viewBox: '0 0 16 16',
        width: 14,
        height: 14,
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': 1.5,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        'aria-hidden': 'true',
    });
    svg.append(svgEl('circle', { cx: 7, cy: 7, r: 4.5 }), svgEl('path', { d: 'M10.5 10.5L13.5 13.5' }));
    return svg;
}
function createCloseIcon() {
    const svg = svgEl('svg', {
        class: 'lk-icon',
        viewBox: '0 0 16 16',
        width: 12,
        height: 12,
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': 1.6,
        'stroke-linecap': 'round',
        'aria-hidden': 'true',
    });
    svg.append(svgEl('path', { d: 'M4 4l8 8M12 4l-8 8' }));
    return svg;
}
function createExternalIcon() {
    const svg = svgEl('svg', {
        class: 'lk-icon lk-app-switcher__item-ext',
        viewBox: '0 0 16 16',
        width: 12,
        height: 12,
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': 1.5,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        'aria-hidden': 'true',
    });
    svg.append(svgEl('path', { d: 'M6 10l6-6' }), svgEl('path', { d: 'M7.5 4H12v4.5' }));
    return svg;
}
function createFallbackAppIcon() {
    const svg = svgEl('svg', {
        class: 'lk-icon',
        viewBox: '0 0 16 16',
        width: 16,
        height: 16,
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': 1.4,
        'stroke-linejoin': 'round',
        'aria-hidden': 'true',
    });
    svg.append(svgEl('rect', { x: 2.5, y: 2.5, width: 4.5, height: 4.5, rx: 1 }), svgEl('rect', { x: 9, y: 2.5, width: 4.5, height: 4.5, rx: 1 }), svgEl('rect', { x: 2.5, y: 9, width: 4.5, height: 4.5, rx: 1 }), svgEl('rect', { x: 9, y: 9, width: 4.5, height: 4.5, rx: 1 }));
    return svg;
}
function createSpecIcon(spec, size) {
    if (!spec)
        return null;
    const attrs = {
        class: 'lk-icon',
        viewBox: spec.viewBox,
        width: size,
        height: size,
        fill: spec.fill ?? 'none',
        'aria-hidden': 'true',
    };
    if (spec.stroke !== undefined)
        attrs.stroke = spec.stroke;
    if (spec.strokeWidth !== undefined)
        attrs['stroke-width'] = spec.strokeWidth;
    if (spec.strokeLinecap !== undefined)
        attrs['stroke-linecap'] = spec.strokeLinecap;
    if (spec.strokeLinejoin !== undefined)
        attrs['stroke-linejoin'] = spec.strokeLinejoin;
    const svg = svgEl('svg', attrs);
    appendSvgNodes(svg, spec.elements);
    return svg;
}
function isPlainClick(event) {
    return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}
/** Mounts a framework-agnostic, CSP-safe cross-system app switcher into host and returns its disposer. */
export function mountAppSwitcher(host, options = {}) {
    const label = options.label ?? '切换系统';
    const searchPlaceholder = options.searchPlaceholder ?? '搜索应用...';
    const placement = options.placement ?? 'bottom-start';
    const searchable = options.searchable !== false;
    const panelId = `lk-app-switcher-${++switcherSeq}`;
    const endpointLoader = options.endpoint ? createAppSwitcherLoader(options.endpoint) : null;
    const root = el('span', 'lk-app-switcher-host');
    const trigger = el('button', 'lk-btn lk-btn--ghost lk-btn--sm lk-btn--icon lk-app-switcher__trigger');
    trigger.type = 'button';
    trigger.setAttribute('aria-label', label);
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.append(createTriggerIcon());
    root.append(trigger);
    host.replaceChildren(root);
    let catalog = options.catalog ? normalizeAppSwitcherCatalog(options.catalog) : null;
    let loading = false;
    let errorText = '';
    let query = '';
    let activeIndex = -1;
    let disposed = false;
    let loadSeq = 0;
    let detachPanel = null;
    const getCurrentUrl = () => options.currentUrl ?? (typeof window !== 'undefined' ? window.location.href : undefined);
    const close = (restoreFocus = false) => {
        if (!detachPanel)
            return;
        const fn = detachPanel;
        detachPanel = null;
        fn();
        trigger.setAttribute('aria-expanded', 'false');
        trigger.removeAttribute('aria-controls');
        activeIndex = -1;
        query = '';
        options.onOpenChange?.(false);
        if (restoreFocus)
            trigger.focus({ preventScroll: true });
    };
    const openPanel = () => {
        if (disposed || detachPanel)
            return;
        const controller = new AbortController();
        const { signal } = controller;
        const scrim = el('div', 'lk-backdrop lk-app-switcher__scrim');
        scrim.setAttribute('aria-hidden', 'true');
        const panel = el('div', 'lk-popover lk-app-switcher__panel');
        panel.id = panelId;
        panel.tabIndex = -1;
        panel.setAttribute('role', 'dialog');
        panel.setAttribute('aria-label', label);
        let searchInput = null;
        let clearBtn = null;
        if (searchable) {
            const searchWrap = el('div', 'lk-app-switcher__search');
            const input = el('input', 'lk-input lk-input--full lk-app-switcher__search-input');
            input.type = 'text';
            input.placeholder = searchPlaceholder;
            input.setAttribute('aria-label', searchPlaceholder);
            for (const [attr, val] of Object.entries(getNonCredentialInputAttrs())) {
                input.setAttribute(attr, val);
            }
            const clear = el('button', 'lk-app-switcher__search-clear');
            clear.type = 'button';
            clear.hidden = true;
            clear.setAttribute('aria-label', '清空搜索');
            clear.append(createCloseIcon());
            clear.addEventListener('click', () => {
                query = '';
                input.value = '';
                clear.hidden = true;
                activeIndex = -1;
                renderBody();
                input.focus({ preventScroll: true });
            }, { signal });
            input.addEventListener('input', () => {
                query = input.value;
                clear.hidden = query.trim().length === 0;
                activeIndex = -1;
                renderBody();
            }, { signal });
            searchWrap.append(createSearchIcon(), input, clear);
            panel.append(searchWrap);
            searchInput = input;
            clearBtn = clear;
        }
        const body = el('div', 'lk-app-switcher__body');
        const footer = el('div', 'lk-app-switcher__footer');
        footer.hidden = true;
        panel.append(body, footer);
        let renderedLinks = [];
        const updatePosition = () => {
            if (!detachPanel || typeof window === 'undefined')
                return;
            const anchor = trigger.getBoundingClientRect();
            const panelRect = panel.getBoundingClientRect();
            const viewport = window.visualViewport;
            const vpW = viewport?.width ?? window.innerWidth;
            const vpH = viewport?.height ?? window.innerHeight;
            const offX = viewport?.offsetLeft ?? 0;
            const offY = viewport?.offsetTop ?? 0;
            const width = panelRect.width || panel.offsetWidth || Math.min(416, vpW - 16);
            const height = Math.max(panelRect.height || 0, measureNaturalHeight(panel, 360));
            const pos = computePopoverPosition({
                top: anchor.top - offY,
                left: anchor.left - offX,
                width: anchor.width,
                height: anchor.height,
                bottom: anchor.bottom - offY,
                right: anchor.right - offX,
            }, { width, height }, { width: vpW, height: vpH }, { placement, offset: 6, padding: 8 });
            const z = getFloatingZIndex();
            panel.style.top = `${pos.top + offY}px`;
            panel.style.left = `${pos.left + offX}px`;
            panel.style.maxHeight = `${Math.min(520, pos.maxHeight)}px`;
            panel.style.zIndex = String(z);
            scrim.style.zIndex = String(z - 1);
        };
        const syncActive = (scroll = true, moveFocus = false) => {
            renderedLinks.forEach((link, idx) => {
                const isActive = idx === activeIndex;
                link.classList.toggle('lk-app-switcher__item--active', isActive);
                if (isActive && scroll && typeof link.scrollIntoView === 'function') {
                    link.scrollIntoView({ block: 'nearest' });
                }
                if (isActive && moveFocus && typeof link.focus === 'function') {
                    link.focus({ preventScroll: true });
                }
            });
        };
        const renderFooter = () => {
            const portalUrl = sanitizeAppSwitcherUrl(options.portalUrl ?? catalog?.portalUrl);
            if (!portalUrl) {
                footer.hidden = true;
                footer.replaceChildren();
                return;
            }
            const portalLabel = (options.portalLabel ?? catalog?.portalLabel ?? '全部应用门户').trim() || '全部应用门户';
            const link = el('a', 'lk-app-switcher__footer-link');
            link.href = portalUrl;
            link.append(el('span', '', portalLabel), createExternalIcon());
            link.addEventListener('click', () => {
                close(false);
            }, { signal });
            footer.replaceChildren(link);
            footer.hidden = false;
        };
        const renderBody = () => {
            renderedLinks = [];
            body.replaceChildren();
            renderFooter();
            if (loading && !catalog) {
                const state = el('div', 'lk-app-switcher__state');
                state.setAttribute('role', 'status');
                const spinner = el('span', 'lk-spinner');
                spinner.setAttribute('aria-hidden', 'true');
                state.append(spinner, el('span', '', '正在加载应用列表...'));
                body.append(state);
                updatePosition();
                return;
            }
            if (errorText && !catalog) {
                const state = el('div', 'lk-app-switcher__state');
                state.setAttribute('role', 'alert');
                const msg = el('span', '', errorText);
                const retryBtn = el('button', 'lk-btn lk-btn--secondary lk-btn--sm', '重试');
                retryBtn.type = 'button';
                retryBtn.addEventListener('click', () => { void fetchCatalog(true); }, { signal });
                state.append(msg, retryBtn);
                body.append(state);
                updatePosition();
                return;
            }
            const activeCatalog = catalog ?? { groups: [], items: [] };
            const filtered = filterAppSwitcherCatalog(activeCatalog, query);
            const currentId = resolveCurrentAppId(activeCatalog.items, getCurrentUrl(), options.currentAppId);
            if (filtered.totalCount === 0) {
                const state = el('div', 'lk-app-switcher__state');
                const isFiltered = query.trim().length > 0;
                state.append(el('span', '', isFiltered ? '未找到匹配的应用' : '暂无可用应用'));
                if (isFiltered && searchInput && clearBtn) {
                    const resetBtn = el('button', 'lk-btn lk-btn--secondary lk-btn--sm', '清空搜索');
                    resetBtn.type = 'button';
                    resetBtn.addEventListener('click', () => {
                        query = '';
                        searchInput.value = '';
                        clearBtn.hidden = true;
                        activeIndex = -1;
                        renderBody();
                        searchInput.focus({ preventScroll: true });
                    }, { signal });
                    state.append(resetBtn);
                }
                body.append(state);
                updatePosition();
                return;
            }
            for (const groupEntry of filtered.groups) {
                const section = el('section', 'lk-app-switcher__group');
                const titleEl = el('div', 'lk-app-switcher__group-title', groupEntry.group.title);
                const grid = el('div', 'lk-app-switcher__grid');
                for (const item of groupEntry.items) {
                    const itemIdx = renderedLinks.length;
                    const isCurrent = item.id === currentId;
                    const link = el('a', isCurrent ? 'lk-app-switcher__item lk-app-switcher__item--current' : 'lk-app-switcher__item');
                    link.href = item.url;
                    link.dataset.appId = item.id;
                    if (item.openInNewTab) {
                        link.target = '_blank';
                        link.rel = 'noopener noreferrer';
                    }
                    if (isCurrent) {
                        link.setAttribute('aria-current', 'page');
                    }
                    const customIcon = options.renderIcon ? options.renderIcon(item) : null;
                    const spec = customIcon ? undefined : sanitizeAppSwitcherIcon(item.icon);
                    const bare = customIcon ? item.icon?.framed === false : isAppSwitcherIconBare(spec);
                    const iconWrap = el('span', bare ? 'lk-app-switcher__item-icon lk-app-switcher__item-icon--bare' : 'lk-app-switcher__item-icon');
                    iconWrap.setAttribute('aria-hidden', 'true');
                    iconWrap.append(customIcon ?? createSpecIcon(spec, bare ? 26 : 18) ?? createFallbackAppIcon());
                    const textWrap = el('span', 'lk-app-switcher__item-text');
                    const nameEl = el('span', 'lk-app-switcher__item-name', item.shortName ?? item.name);
                    textWrap.append(nameEl);
                    if (item.host) {
                        textWrap.append(el('span', 'lk-app-switcher__item-host', item.host));
                    }
                    link.append(iconWrap, textWrap);
                    if (item.openInNewTab)
                        link.append(createExternalIcon());
                    link.addEventListener('mouseenter', () => {
                        activeIndex = itemIdx;
                        syncActive(false, false);
                    }, { signal });
                    link.addEventListener('focus', () => {
                        activeIndex = itemIdx;
                        syncActive(false, false);
                    }, { signal });
                    link.addEventListener('click', (event) => {
                        options.onSelect?.(item, event);
                        if (isCurrent && isPlainClick(event)) {
                            event.preventDefault();
                            close(true);
                            return;
                        }
                        close(false);
                    }, { signal });
                    renderedLinks.push(link);
                    grid.append(link);
                }
                section.append(titleEl, grid);
                body.append(section);
            }
            if (activeIndex >= renderedLinks.length)
                activeIndex = -1;
            syncActive(false);
            updatePosition();
        };
        const fetchCatalog = async (force) => {
            const loaderFn = options.loadCatalog ?? (endpointLoader ? (opts) => endpointLoader.load(opts) : null);
            if (!loaderFn)
                return;
            if (!force && catalog)
                return;
            const seq = ++loadSeq;
            loading = true;
            errorText = '';
            renderBody();
            try {
                const next = await loaderFn({ force });
                if (disposed || seq !== loadSeq)
                    return;
                catalog = normalizeAppSwitcherCatalog(next);
                loading = false;
                errorText = '';
            }
            catch {
                if (disposed || seq !== loadSeq)
                    return;
                loading = false;
                errorText = '应用列表加载失败';
            }
            if (detachPanel)
                renderBody();
        };
        const onKeydown = (event) => {
            if (isImeComposing(event) || event.defaultPrevented)
                return;
            if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                close(true);
                return;
            }
            const total = renderedLinks.length;
            if (total === 0)
                return;
            const inSearch = searchInput !== null && event.target === searchInput;
            if (event.key === 'ArrowDown') {
                event.preventDefault();
                activeIndex = moveAppSwitcherIndex(total, activeIndex, 'next');
                syncActive(true, !inSearch);
            }
            else if (event.key === 'ArrowUp') {
                event.preventDefault();
                activeIndex = moveAppSwitcherIndex(total, activeIndex, 'prev');
                syncActive(true, !inSearch);
            }
            else if (!inSearch && event.key === 'ArrowRight') {
                event.preventDefault();
                activeIndex = moveAppSwitcherIndex(total, activeIndex, 'next');
                syncActive(true, true);
            }
            else if (!inSearch && event.key === 'ArrowLeft') {
                event.preventDefault();
                activeIndex = moveAppSwitcherIndex(total, activeIndex, 'prev');
                syncActive(true, true);
            }
            else if (!inSearch && event.key === 'Home') {
                event.preventDefault();
                activeIndex = moveAppSwitcherIndex(total, activeIndex, 'first');
                syncActive(true, true);
            }
            else if (!inSearch && event.key === 'End') {
                event.preventDefault();
                activeIndex = moveAppSwitcherIndex(total, activeIndex, 'last');
                syncActive(true, true);
            }
            else if (event.key === 'Enter' && (inSearch || event.target === panel) && activeIndex >= 0) {
                const targetLink = renderedLinks[activeIndex];
                if (targetLink) {
                    event.preventDefault();
                    targetLink.click();
                }
            }
        };
        const onPointerdown = (event) => {
            const path = typeof event.composedPath === 'function' ? event.composedPath() : [];
            if (path.includes(trigger) || path.includes(panel) || path.includes(scrim))
                return;
            const target = event.target;
            if (target instanceof Node && (trigger.contains(target) || panel.contains(target) || scrim.contains(target)))
                return;
            close(false);
        };
        const onScroll = (event) => {
            const path = typeof event.composedPath === 'function' ? event.composedPath() : [];
            if (path.includes(panel))
                return;
            const target = event.target;
            if (target instanceof Node && panel.contains(target))
                return;
            updatePosition();
        };
        scrim.addEventListener('click', (event) => {
            event.stopPropagation();
            close(true);
        }, { signal });
        document.body.append(scrim, panel);
        trigger.setAttribute('aria-expanded', 'true');
        trigger.setAttribute('aria-controls', panelId);
        const unsubscribeOverlay = subscribeOverlayOpen(() => close(false));
        detachPanel = () => {
            controller.abort();
            unsubscribeOverlay();
            panel.remove();
            scrim.remove();
        };
        window.addEventListener('keydown', onKeydown, { capture: true, signal });
        document.addEventListener('pointerdown', onPointerdown, { capture: true, signal });
        window.addEventListener('scroll', onScroll, { capture: true, signal });
        window.addEventListener('resize', updatePosition, { signal });
        window.visualViewport?.addEventListener('resize', updatePosition, { signal });
        window.visualViewport?.addEventListener('scroll', updatePosition, { signal });
        renderBody();
        options.onOpenChange?.(true);
        (searchInput ?? panel).focus({ preventScroll: true });
        if (!catalog && (options.loadCatalog || endpointLoader)) {
            void fetchCatalog(false);
        }
    };
    const onTriggerClick = () => {
        if (detachPanel)
            close(true);
        else
            openPanel();
    };
    trigger.addEventListener('click', onTriggerClick);
    return () => {
        disposed = true;
        loadSeq += 1;
        close(false);
        trigger.removeEventListener('click', onTriggerClick);
        root.remove();
    };
}
