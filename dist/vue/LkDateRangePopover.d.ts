import { type PropType, type SlotsType, type VNodeChild } from 'vue';
import { type DateRangeValue } from '../core/calendar.js';
import type { PopoverPlacement } from '../core/position.js';
import { type NamedTimeRangePreset } from '../core/timeRange.js';
export interface LkDateRangePopoverProps {
    modelValue?: DateRangeValue;
    open?: boolean;
    presets?: readonly NamedTimeRangePreset[];
    minDate?: string;
    maxDate?: string;
    maxDays?: number;
    allowFuture?: boolean;
    placeholder?: string;
    timezoneLabel?: string;
    applyLabel?: string;
    cancelLabel?: string;
    placement?: PopoverPlacement;
    disabled?: boolean;
    teleportTo?: string | false;
    nowMs?: number;
}
export declare const LkDateRangePopover: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    modelValue: {
        type: PropType<DateRangeValue | undefined>;
        default: undefined;
    };
    open: {
        type: PropType<boolean | undefined>;
        default: undefined;
    };
    presets: {
        type: PropType<readonly NamedTimeRangePreset[] | undefined>;
        default: undefined;
    };
    minDate: {
        type: StringConstructor;
        default: undefined;
    };
    maxDate: {
        type: StringConstructor;
        default: undefined;
    };
    maxDays: {
        type: NumberConstructor;
        default: undefined;
    };
    allowFuture: {
        type: BooleanConstructor;
        default: boolean;
    };
    placeholder: {
        type: StringConstructor;
        default: string;
    };
    timezoneLabel: {
        type: StringConstructor;
        default: string;
    };
    applyLabel: {
        type: StringConstructor;
        default: string;
    };
    cancelLabel: {
        type: StringConstructor;
        default: string;
    };
    placement: {
        type: PropType<PopoverPlacement>;
        default: string;
    };
    disabled: {
        type: BooleanConstructor;
        default: boolean;
    };
    teleportTo: {
        type: PropType<string | false>;
        default: string;
    };
    nowMs: {
        type: NumberConstructor;
        default: undefined;
    };
}>, () => import("vue").VNode<import("vue").RendererNode, import("vue").RendererElement, {
    [key: string]: any;
}>, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    'update:modelValue': (_value: DateRangeValue) => true;
    'update:open': (_value: boolean) => true;
    apply: (_value: DateRangeValue) => true;
    cancel: () => true;
}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    modelValue: {
        type: PropType<DateRangeValue | undefined>;
        default: undefined;
    };
    open: {
        type: PropType<boolean | undefined>;
        default: undefined;
    };
    presets: {
        type: PropType<readonly NamedTimeRangePreset[] | undefined>;
        default: undefined;
    };
    minDate: {
        type: StringConstructor;
        default: undefined;
    };
    maxDate: {
        type: StringConstructor;
        default: undefined;
    };
    maxDays: {
        type: NumberConstructor;
        default: undefined;
    };
    allowFuture: {
        type: BooleanConstructor;
        default: boolean;
    };
    placeholder: {
        type: StringConstructor;
        default: string;
    };
    timezoneLabel: {
        type: StringConstructor;
        default: string;
    };
    applyLabel: {
        type: StringConstructor;
        default: string;
    };
    cancelLabel: {
        type: StringConstructor;
        default: string;
    };
    placement: {
        type: PropType<PopoverPlacement>;
        default: string;
    };
    disabled: {
        type: BooleanConstructor;
        default: boolean;
    };
    teleportTo: {
        type: PropType<string | false>;
        default: string;
    };
    nowMs: {
        type: NumberConstructor;
        default: undefined;
    };
}>> & Readonly<{
    onApply?: ((_value: DateRangeValue) => any) | undefined;
    onCancel?: (() => any) | undefined;
    "onUpdate:modelValue"?: ((_value: DateRangeValue) => any) | undefined;
    "onUpdate:open"?: ((_value: boolean) => any) | undefined;
}>, {
    modelValue: DateRangeValue | undefined;
    open: boolean | undefined;
    presets: readonly NamedTimeRangePreset[] | undefined;
    minDate: string;
    maxDate: string;
    maxDays: number;
    allowFuture: boolean;
    placeholder: string;
    timezoneLabel: string;
    applyLabel: string;
    cancelLabel: string;
    placement: PopoverPlacement;
    disabled: boolean;
    teleportTo: string | false;
    nowMs: number;
}, SlotsType<{
    trigger?: (props: {
        open: boolean;
        toggle: () => void;
        label: string;
        disabled: boolean;
    }) => VNodeChild;
}>, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
