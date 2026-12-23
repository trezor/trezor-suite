import { type ReactNode, type RefObject, useContext } from 'react';

import styled from 'styled-components';

import {
    LayoutFooterSlot,
    LayoutHeaderSlot,
} from '#src/components/suite/layouts/SuiteLayout/LayoutSlots';
import { LayoutPayloadContext } from '#src/support/suite/LayoutContext';

const ScrollArea = styled.div<{ $isContentStatic: boolean }>`
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
    overflow: ${({ $isContentStatic }) => ($isContentStatic ? 'hidden' : 'hidden auto')};
    position: relative;
`;

const Content = styled.div<{ $isContentStatic: boolean }>`
    display: flex;
    flex-direction: column;
    flex: 1;
    width: 100%;
    min-width: 0;
    min-height: ${({ $isContentStatic }) => ($isContentStatic ? '0' : 'auto')};
    padding: ${({ $isContentStatic }) => ($isContentStatic ? '0' : '40px 48px 64px')};

    @media (width <= 900px) {
        padding: ${({ $isContentStatic }) => ($isContentStatic ? '0' : '24px 20px 48px')};
    }
`;

type NorthStarPageScrollAreaProps = {
    children: ReactNode;
    scrollRef: RefObject<HTMLDivElement | null>;
    'data-testid'?: string;
};

/** The page panel's scroll container: the top bar and the sidebar stay put around it. */
export const NorthStarPageScrollArea = ({
    children,
    scrollRef,
    'data-testid': dataTest,
}: NorthStarPageScrollAreaProps) => {
    const { isContentStatic = false } = useContext(LayoutPayloadContext);

    return (
        <ScrollArea data-testid="@app" ref={scrollRef} $isContentStatic={isContentStatic}>
            <LayoutHeaderSlot />
            <Content data-testid={dataTest} $isContentStatic={isContentStatic}>
                {children}
            </Content>
            <LayoutFooterSlot />
        </ScrollArea>
    );
};
