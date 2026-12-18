import { useEffect, useRef } from 'react';

import styled from 'styled-components';

import { Text } from '@trezor/components';

import { GlobalSearchResultHint } from './GlobalSearchResultHint';
import { GlobalSearchResultIcon } from './GlobalSearchResultIcon';
import { type GlobalSearchItem } from './globalSearchTypes';

const RowButton = styled.button<{ $isActive: boolean }>`
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    padding: 6px 8px;
    border: 0;
    border-radius: 10px;
    background: ${({ theme, $isActive }) =>
        $isActive ? theme.elementFillGhostHovered : 'transparent'};
    text-align: left;
    cursor: pointer;
`;

const Title = styled.div`
    flex: 1 1 auto;
    min-width: 0;
`;

const Hint = styled.div`
    flex: 0 1 auto;
    min-width: 0;
    max-width: 60%;
    text-align: right;
`;

type GlobalSearchResultRowProps = {
    item: GlobalSearchItem;
    isActive: boolean;
    onSelect: (item: GlobalSearchItem) => void;
    onHover: (item: GlobalSearchItem) => void;
};

export const GlobalSearchResultRow = ({
    item,
    isActive,
    onSelect,
    onHover,
}: GlobalSearchResultRowProps) => {
    const rowRef = useRef<HTMLButtonElement>(null);

    // Keeps the row picked with the arrow keys in view.
    useEffect(() => {
        if (isActive) {
            rowRef.current?.scrollIntoView({ block: 'nearest' });
        }
    }, [isActive]);

    return (
        <RowButton
            ref={rowRef}
            type="button"
            role="option"
            aria-selected={isActive}
            tabIndex={-1}
            $isActive={isActive}
            onMouseMove={() => onHover(item)}
            onClick={() => onSelect(item)}
            data-testid={`@global-search/result/${item.section}`}
        >
            <GlobalSearchResultIcon icon={item.icon} />
            <Title>
                <Text typographyStyle="body-sm" ellipsisLineCount={1}>
                    {item.title}
                </Text>
            </Title>
            {item.hint !== undefined && (
                <Hint>
                    <GlobalSearchResultHint hint={item.hint} />
                </Hint>
            )}
        </RowButton>
    );
};
