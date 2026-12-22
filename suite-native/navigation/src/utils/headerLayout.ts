type GetHeaderLayoutParams = {
    hasSideActionHost: boolean;
    hasLeftIcon: boolean;
    hasRightIcon: boolean;
    isRightIconInline: boolean;
    hasContent: boolean;
    isCollapsible: boolean;
};

export const getHeaderLayout = ({
    hasSideActionHost,
    hasLeftIcon,
    hasRightIcon,
    isRightIconInline,
    hasContent,
    isCollapsible,
}: GetHeaderLayoutParams) => {
    const hasOnlySideActions = hasSideActionHost && !hasLeftIcon && !isRightIconInline;

    return {
        // The group owns the portal even while its actions are inline. Replacing it
        // with bare children would discard open sheets such as account rename.
        isRightIconGrouped: hasRightIcon && !isRightIconInline,
        hasReservedIconSpace: !hasOnlySideActions,
        isCollapsed: hasOnlySideActions && !hasContent,
        isFloating: hasOnlySideActions && isCollapsible,
    };
};
