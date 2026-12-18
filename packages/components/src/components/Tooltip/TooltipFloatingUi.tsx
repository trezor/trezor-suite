import {
    type CSSProperties,
    type HTMLProps,
    type MutableRefObject,
    type ReactNode,
    type RefObject,
    cloneElement,
    createContext,
    forwardRef,
    isValidElement,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';

import {
    FloatingPortal,
    arrow,
    autoUpdate,
    flip,
    offset,
    shift as shiftFloatingUI,
    size,
    useDismiss,
    useFloating,
    useFocus,
    useHover,
    useInteractions,
    useMergeRefs,
    useRole,
    useTransitionStyles,
} from '@floating-ui/react';
import type { Placement, ShiftOptions, UseFloatingReturn } from '@floating-ui/react';

import { throwError } from '@trezor/utils';

/**
 * Based on https://floating-ui.com/docs/tooltip but heavily modified
 */

const TRANSITION_DURATION_MS = 250;
const TOOLTIP_VIEWPORT_PADDING = 8;

type ApplyTooltipSizeParams = {
    availableWidth: number;
    availableHeight: number;
    elements: {
        floating: HTMLElement;
    };
};

const applyTooltipSize = ({
    availableWidth,
    availableHeight,
    elements,
}: ApplyTooltipSizeParams): void => {
    Object.assign(elements.floating.style, {
        maxWidth: `${Math.max(0, availableWidth)}px`,
        maxHeight: `${Math.max(0, availableHeight)}px`,
    });
};

type ArrowRef = RefObject<SVGSVGElement | null>;

type Delay = {
    open: number;
    close: number;
};

interface TooltipOptions {
    isActive?: boolean; // Determines if the tooltip is active - reacts to the hovering
    isInitiallyOpen?: boolean;
    placement?: Placement;
    isOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    offset: number;
    shift?: ShiftOptions;
    delay: Delay;
    disableFlip?: boolean;
}

type UseTooltipReturn = ReturnType<typeof useInteractions> & {
    open: boolean;
    setOpen: (open: boolean) => void;
    arrowRef: RefObject<SVGSVGElement | null>;
} & UseFloatingReturn;

export const useTooltip = ({
    isActive = true,
    isInitiallyOpen = false,
    placement = 'top',
    isOpen: isControlledOpen,
    onOpenChange: setControlledOpen,
    offset: offsetValue,
    delay,
    shift,
    disableFlip = false,
}: TooltipOptions): UseTooltipReturn => {
    const arrowRef = useRef<SVGSVGElement | null>(null);
    const [isUncontrolledTooltipOpen, setIsUncontrolledTooltipOpen] = useState(isInitiallyOpen);

    // NOTE: if the tooltip is overall inactive (isActive === false), always hide it / never display it
    const open = isActive === false ? false : (isControlledOpen ?? isUncontrolledTooltipOpen);
    const setOpen = setControlledOpen ?? setIsUncontrolledTooltipOpen;

    const middleware = useMemo(() => {
        const shiftOptions = shift || { padding: TOOLTIP_VIEWPORT_PADDING };

        return [
            offset(offsetValue),
            ...(!disableFlip ? [flip()] : []),
            shiftFloatingUI(shiftOptions),
            size({
                apply: applyTooltipSize,
                padding: shiftOptions.padding,
            }),
            arrow({ element: arrowRef }),
        ];
    }, [offsetValue, shift, disableFlip, arrowRef]);

    const data = useFloating({
        placement,
        open,
        onOpenChange: setOpen,
        whileElementsMounted: autoUpdate,
        middleware,
    });

    const { context } = data;

    const hover = useHover(context, {
        move: false,
        enabled: isControlledOpen == null,
        delay,
    });
    const focus = useFocus(context, {
        enabled: isControlledOpen == null,
    });
    const dismiss = useDismiss(context);
    const role = useRole(context, { role: 'tooltip' });

    const interactions = useInteractions([hover, focus, dismiss, role]);

    return useMemo(
        () => ({
            open,
            setOpen,
            ...interactions,
            ...data,
            arrowRef,
        }),
        [open, setOpen, interactions, data],
    );
};

type ContextType = ReturnType<typeof useTooltip>;

export const TooltipContext = createContext<ContextType | null>(null);

export const useTooltipState = (): ContextType =>
    useContext(TooltipContext) ?? throwError('Tooltip components must be wrapped in <Tooltip />');

type TooltipFloatingUiProps = TooltipOptions & {
    children: ReactNode;
    onVisibilityChange?: (open: boolean) => void;
};

export const TooltipFloatingUi = ({
    children,
    onVisibilityChange,
    ...options
}: TooltipFloatingUiProps) => {
    // This can accept any props as options, e.g. `placement`,
    // or other positioning options.
    const tooltip = useTooltip(options);
    useEffect(() => {
        if (!tooltip.open || !onVisibilityChange) return;
        onVisibilityChange(true);

        return () => onVisibilityChange(false);
    }, [tooltip.open, onVisibilityChange]);

    return <TooltipContext.Provider value={tooltip}>{children}</TooltipContext.Provider>;
};

type TooltipTriggerProps = HTMLProps<HTMLElement>;

export const TooltipTrigger = forwardRef<HTMLElement, TooltipTriggerProps>(
    ({ children, ...props }, propRef) => {
        const state = useTooltipState();

        const childrenRef = (children as any).ref;
        const ref = useMergeRefs([state.refs.setReference, propRef, childrenRef]);

        if (!isValidElement(children)) {
            return <div>Invalid React Element</div>;
        }

        return cloneElement(
            children,
            state.getReferenceProps({
                ref,
                ...props,
                ...(children.props || {}),
                'data-state': state.open ? 'open' : 'closed',
            } as HTMLProps<Element>),
        );
    },
);

export type ArrowProps = { ref: ArrowRef; context: UseFloatingReturn['context'] };

type TooltipContentProps = HTMLProps<HTMLDivElement> & {
    arrowRender?: (props: ArrowProps) => ReactNode;
    appendTo?: HTMLElement | null | MutableRefObject<HTMLElement | null>;
};

export const TooltipContent = forwardRef<HTMLDivElement, TooltipContentProps>((props, propRef) => {
    const { arrowRender, appendTo, ...htmlProps } = props;

    const state = useTooltipState();
    const ref = useMergeRefs([state.refs.setFloating, propRef]);

    const { isMounted, styles } = useTransitionStyles(state.context, {
        duration: TRANSITION_DURATION_MS,
        initial: {
            opacity: 0,
        },
    });

    if (!isMounted) return null;

    // This is needed to allow passing of custom styled into TooltipContent.
    // This required for z-index.
    //
    // @see https://floating-ui.com/docs/misc#z-index-stacking
    const floatingProps = state.getFloatingProps(htmlProps);
    const { style, children, ...restOfFloatingProps } = floatingProps;

    return (
        <FloatingPortal root={appendTo}>
            <div
                ref={ref}
                style={{
                    ...state.floatingStyles,
                    ...(style as CSSProperties),
                    ...styles,
                    boxSizing: 'border-box',
                    display: 'flex',
                    flexDirection: 'column',
                }}
                {...restOfFloatingProps}
            >
                {arrowRender?.({ ref: state.arrowRef, context: state.context })}
                {children as ReactNode}
            </div>
        </FloatingPortal>
    );
});
