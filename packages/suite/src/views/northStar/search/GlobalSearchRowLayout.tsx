import { type ReactNode, useEffect, useRef } from 'react';

import styled from 'styled-components';

import { Column, Text } from '@trezor/components';

const Option = styled.div<{ $isSelected: boolean }>`
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 52px;
    padding: 8px 12px;
    border-radius: 10px;
    cursor: pointer;
    background: ${({ $isSelected, theme }) =>
        $isSelected ? theme.elementFillNeutralSoft : 'transparent'};
`;

const IconSlot = styled.span`
    display: flex;
    flex: 0 0 32px;
    align-items: center;
    justify-content: center;
`;

type GlobalSearchRowLayoutProps = {
    optionId: string;
    icon: ReactNode;
    title: ReactNode;
    subtitle?: ReactNode;
    /** What stands at the right end, such as a total. */
    value?: ReactNode;
    isSelected: boolean;
    onClick: () => void;
    onPointerMove: () => void;
};

/**
 * One result. Focus stays in the search field the whole time, so the row is an option the field
 * points at, not a button of its own.
 */
export const GlobalSearchRowLayout = ({
    optionId,
    icon,
    title,
    subtitle,
    value,
    isSelected,
    onClick,
    onPointerMove,
}: GlobalSearchRowLayoutProps) => {
    const optionRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (isSelected) {
            optionRef.current?.scrollIntoView({ block: 'nearest' });
        }
    }, [isSelected]);

    return (
        <Option
            ref={optionRef}
            id={optionId}
            role="option"
            aria-selected={isSelected}
            $isSelected={isSelected}
            onClick={onClick}
            onPointerMove={onPointerMove}
            // Keeps the focus in the field, so a click does not close the results first.
            onMouseDown={event => event.preventDefault()}
        >
            <IconSlot>{icon}</IconSlot>
            <Column flex="1" minWidth={0} alignItems="flex-start">
                <Text typographyStyle="body-md" ellipsisLineCount={1}>
                    {title}
                </Text>
                {subtitle !== undefined && (
                    <Text typographyStyle="body-sm" color="contentSecondary" ellipsisLineCount={1}>
                        {subtitle}
                    </Text>
                )}
            </Column>
            {value !== undefined && <Text typographyStyle="body-md">{value}</Text>}
        </Option>
    );
};
