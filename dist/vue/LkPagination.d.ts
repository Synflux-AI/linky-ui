export interface LkPaginationProps {
    page: number;
    pageSize: number;
    total: number;
    showTotal?: boolean;
}
export declare const LkPagination: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    page: {
        type: NumberConstructor;
        required: true;
    };
    pageSize: {
        type: NumberConstructor;
        required: true;
    };
    total: {
        type: NumberConstructor;
        required: true;
    };
    showTotal: {
        type: BooleanConstructor;
        default: boolean;
    };
}>, () => import("vue").VNode<import("vue").RendererNode, import("vue").RendererElement, {
    [key: string]: any;
}>, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    'update:page': (_page: number) => true;
}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    page: {
        type: NumberConstructor;
        required: true;
    };
    pageSize: {
        type: NumberConstructor;
        required: true;
    };
    total: {
        type: NumberConstructor;
        required: true;
    };
    showTotal: {
        type: BooleanConstructor;
        default: boolean;
    };
}>> & Readonly<{
    "onUpdate:page"?: ((_page: number) => any) | undefined;
}>, {
    showTotal: boolean;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
