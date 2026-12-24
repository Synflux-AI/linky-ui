/** JavaScript mirror of `tokens.css` for Canvas, SVG, and chart runtimes. */
export declare const LINKY_TOKENS: {
    readonly color: {
        readonly canvas: '#f8fafc';
        readonly surface: '#ffffff';
        readonly surfaceMuted: '#f1f5f9';
        readonly surfaceSubtle: '#e2e8f0';
        readonly border: '#e2e8f0';
        readonly borderStrong: '#cbd5e1';
        readonly inkStrong: '#0f172a';
        readonly ink: '#1e293b';
        readonly ink2: '#475569';
        readonly ink3: '#64748b';
        readonly ink4: '#94a3b8';
        readonly primary: {
            readonly 50: '#f0f1fa';
            readonly 100: '#dee1f4';
            readonly 200: '#bdc3e8';
            readonly 300: '#979fdb';
            readonly 400: '#6c78cc';
            readonly 500: '#4f5ec2';
            readonly 600: '#3e4ebc';
            readonly 700: '#3745a6';
            readonly 800: '#313d90';
            readonly 900: '#293378';
            readonly 950: '#20275a';
        };
        readonly ok: '#15803d';
        readonly okSoft: '#dcfce7';
        readonly okBorder: 'rgba(21, 128, 61, 0.25)';
        readonly warn: '#b45309';
        readonly warnSoft: '#fef3c7';
        readonly warnBorder: '#fcd34d';
        readonly alert: '#c2410c';
        readonly alertSoft: '#fff7ed';
        readonly alertBorder: '#fdba74';
        readonly err: '#b91c1c';
        readonly errStrong: '#dc2626';
        readonly errSoft: '#fee2e2';
        readonly errBorder: 'rgba(185, 28, 28, 0.25)';
    };
    readonly font: {
        readonly sans: "system-ui, -apple-system, 'PingFang SC', 'Noto Sans SC', 'Microsoft YaHei', sans-serif";
        readonly mono: "ui-monospace, 'SF Mono', 'JetBrains Mono', Menlo, Consolas, monospace";
    };
    readonly size: {
        readonly controlH: '32px';
        readonly controlHSm: '28px';
        readonly badgeH: '20px';
    };
    readonly radius: {
        readonly xs: '4px';
        readonly item: '5px';
        readonly control: '6px';
        readonly card: '12px';
        readonly dialog: '12px';
    };
    readonly shadow: {
        readonly segment: '0 1px 2px rgba(15, 23, 42, 0.06)';
        readonly card: '0 1px 0 rgba(15, 23, 42, 0.03), 0 1px 2px rgba(15, 23, 42, 0.04)';
        readonly popover: '0 1px 0 rgba(15, 23, 42, 0.03), 0 4px 16px rgba(15, 23, 42, 0.06)';
        readonly modal: '0 12px 40px -8px rgba(15, 23, 42, 0.14)';
    };
};
export type LinkyTokens = typeof LINKY_TOKENS;
