import {
    type MouseEvent as ReactMouseEvent,
    type ReactNode,
    useLayoutEffect,
    useState,
} from 'react';
import { useSelector } from 'react-redux';

import styled from 'styled-components';

import { RedactNumbersContext, selectIsDiscreteModeActive } from '@suite-common/discreet-mode';

import { AmountMask } from './AmountMask';
import { RedactNumericalValue } from './RedactNumericalValue';
import { ScrambledValue } from './ScrambledValue';
import { type ScrambleAnimation, createAnimation, onToggle } from './scramble';
import { ScrambleContext } from './useScramble';

const hidden = { shouldRedactNumbers: true, AmountMask };
const visible = { shouldRedactNumbers: false };

const containsPoint = (rect: DOMRect, { clientX, clientY }: MouseEvent) =>
    clientX >= rect.left && clientX < rect.right && clientY >= rect.top && clientY < rect.bottom;

const Wrapper = styled.span`
    font-variant-numeric: tabular-nums;
    display: inline;
`;

export type HiddenPlaceholderProps = {
    /** Replace opaque content such as an address or graph, which cannot redact itself. */
    hideContent?: boolean;
    /** Keep the content visible and mounted without hovering, for example while the user edits it. */
    isRevealed?: boolean;
    className?: string;
    'data-testid'?: string;
} & ({ children: ReactNode; value?: never } | { children?: never; value: string | number });

export const HiddenPlaceholder = ({
    children,
    value,
    hideContent,
    isRevealed = false,
    className,
    'data-testid': dataTestId,
}: HiddenPlaceholderProps) => {
    const [hover, setHover] = useState<{ element: HTMLSpanElement; bounds: DOMRect }>();
    const [animation, setAnimation] = useState<ScrambleAnimation>(null);
    const discreetMode = useSelector(selectIsDiscreteModeActive);
    // Keep the masked renderers mounted until the reveal finishes, even after Redux switches off.
    const shouldRedactNumbers = !isRevealed && (animation !== null || (discreetMode && !hover));

    useLayoutEffect(
        () =>
            onToggle(next => {
                setHover(undefined);
                setAnimation(next);
            }),
        [],
    );

    useLayoutEffect(() => animation?.onFinish(() => setAnimation(null)), [animation]);

    const reveal = ({ currentTarget }: ReactMouseEvent<HTMLSpanElement>) => {
        setHover({ element: currentTarget, bounds: currentTarget.getBoundingClientRect() });
        setAnimation(createAnimation('reveal'));
    };

    const hide = () => {
        setHover(undefined);
        setAnimation(createAnimation('hide'));
    };

    // The value can shrink away from a stationary pointer. Keep the original hit area
    // without reserving layout space or intercepting clicks on neighboring elements.
    useLayoutEffect(() => {
        if (!hover) return;

        const onMove = (event: MouseEvent) => {
            if (containsPoint(hover.bounds, event)) return;
            if (event.target instanceof Node && hover.element.contains(event.target)) return;
            hide();
        };

        const controller = new AbortController();
        const { signal } = controller;
        window.addEventListener('mousemove', onMove, { signal, capture: true });
        window.addEventListener('scroll', hide, { signal, capture: true });
        window.addEventListener('blur', hide, { signal });
        document.documentElement.addEventListener('mouseleave', hide, { signal });

        return () => controller.abort();
    }, [hover]);

    let content = value ?? children;
    if (shouldRedactNumbers && hideContent) {
        content = <ScrambledValue />;
    } else if (
        shouldRedactNumbers &&
        (typeof content === 'string' || typeof content === 'number')
    ) {
        content = <RedactNumericalValue value={content} />;
    }

    return (
        <Wrapper
            onMouseEnter={discreetMode && !hover ? reveal : undefined}
            onMouseLeave={
                hover
                    ? event => {
                          if (!containsPoint(hover.bounds, event.nativeEvent)) hide();
                      }
                    : undefined
            }
            className={className}
            data-testid={dataTestId}
        >
            <ScrambleContext.Provider value={animation}>
                <RedactNumbersContext.Provider value={shouldRedactNumbers ? hidden : visible}>
                    {content}
                </RedactNumbersContext.Provider>
            </ScrambleContext.Provider>
        </Wrapper>
    );
};
