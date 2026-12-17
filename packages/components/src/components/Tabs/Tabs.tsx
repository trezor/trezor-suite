import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';

import styled from 'styled-components';

import { TabsContext } from './TabsContext';
import { TabsItem } from './TabsItem';
import { type TabsSize } from './types';
import { TRANSFORM_OPTIONS, mapSizeToContainerPaddingBottom } from './utils';
import {
    type FrameProps,
    type FramePropsKeys,
    pickAndPrepareFrameProps,
    withFrameProps,
} from '../../utils/frameProps';
import { type TransientProps } from '../../utils/transientProps';
import { Row } from '../Flex/Flex';

export const allowedTabsFrameProps = ['margin'] as const satisfies FramePropsKeys[];
type AllowedFrameProps = Pick<FrameProps, (typeof allowedTabsFrameProps)[number]>;

type ContainerProps = TransientProps<AllowedFrameProps> & {
    $hasBorder?: boolean;
    $size: TabsSize;
};

// Scaling a 1px line magnifies pixel rounding at fractional browser zoom levels.
const INDICATOR_BASE_WIDTH = 100;

const Container = styled.div<ContainerProps>`
    width: 100%;
    padding-bottom: ${mapSizeToContainerPaddingBottom};
    border-bottom: 1px solid ${({ theme }) => theme.borderNeutral};
    position: relative;

    ${({ $hasBorder }) => !$hasBorder && `border-bottom: 0;`}

    &::after {
        content: '';
        position: absolute;
        bottom: 0;
        left: 0;
        width: ${INDICATOR_BASE_WIDTH}px;
        height: 2px;
        background: ${({ theme }) => theme.contentPrimary};
        transform: translateX(var(--indicator-x)) scaleX(var(--indicator-scale));
        transform-origin: left;
        transition: transform ${TRANSFORM_OPTIONS};
    }

    ${withFrameProps}
`;

export type TabsProps = AllowedFrameProps & {
    children: ReactNode;
    activeItemId?: string;
    isDisabled?: boolean;
    hasBorder?: boolean;
    size?: TabsSize;
};

const Tabs = ({
    isDisabled = false,
    hasBorder = true,
    size = 'medium',
    activeItemId,
    children,
    ...rest
}: TabsProps) => {
    const [indicatorWidth, setIndicatorWidth] = useState(0);
    const [indicatorPosition, setIndicatorPosition] = useState(0);
    const tabsRefs = useRef<Map<string, HTMLDivElement | null>>(new Map());
    const containerRef = useRef<HTMLDivElement>(null);
    const frameProps = pickAndPrepareFrameProps(rest, allowedTabsFrameProps);

    const setTabRef = useCallback(
        (id: string) => (el: HTMLDivElement) => {
            tabsRefs.current.set(id, el);
        },
        [],
    );

    const updateIndicator = useCallback(() => {
        if (!activeItemId) return;

        const activeItemEl = tabsRefs.current.get(activeItemId);
        const width = activeItemEl?.getBoundingClientRect()?.width;
        const position = activeItemEl?.offsetLeft;

        setIndicatorWidth(width ?? 0);
        setIndicatorPosition(position ?? 0);
    }, [activeItemId, setIndicatorWidth, setIndicatorPosition]);

    useEffect(() => {
        updateIndicator();

        if (!containerRef.current) return undefined;

        const observer = new ResizeObserver(() => {
            updateIndicator();
        });

        observer.observe(containerRef.current);

        return () => observer.disconnect();
    }, [updateIndicator]);

    return (
        <TabsContext.Provider value={{ activeItemId, isDisabled, size, setTabRef }}>
            <Container
                ref={containerRef}
                data-component="Tabs"
                $hasBorder={hasBorder}
                style={{
                    '--indicator-x': `${indicatorPosition}px`,
                    '--indicator-scale': indicatorWidth / INDICATOR_BASE_WIDTH,
                }}
                $size={size}
                {...frameProps}
            >
                <Row alignItems="stretch" gap={12}>
                    {children}
                </Row>
            </Container>
        </TabsContext.Provider>
    );
};

Tabs.Item = TabsItem;

export { Tabs };
