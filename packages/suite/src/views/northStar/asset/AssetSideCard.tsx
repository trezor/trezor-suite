import { type ReactNode } from 'react';

import styled from 'styled-components';

import { Icon, type IconComponent, Text } from '@trezor/components';

const Card = styled.section<{ $isOpen: boolean }>`
    display: flex;
    flex: ${({ $isOpen }) => ($isOpen ? '1 1 auto' : '0 0 auto')};
    flex-direction: column;
    min-height: 0;
    overflow: hidden;
    border-radius: 16px;
    border: 1px solid ${({ theme }) => theme.surfaceBorderSunken};
    background: ${({ theme }) => theme.surfaceFillRaised};
`;

const FoldedBar = styled.button`
    display: flex;
    align-items: center;
    gap: 12px;
    height: 56px;
    padding: 0 16px;
    border: 0;
    background: transparent;
    cursor: pointer;
    text-align: left;

    &:focus-visible {
        outline: 2px solid ${({ theme }) => theme.elementBorderFocusRing};
        outline-offset: -2px;
    }
`;

// A folded card stays mounted, so whatever was typed into it is still there when it opens again.
const Content = styled.div<{ $isOpen: boolean }>`
    display: ${({ $isOpen }) => ($isOpen ? 'flex' : 'none')};
    flex-direction: column;
    flex: 1;
    min-height: 0;
    overflow: hidden auto;
`;

type AssetSideCardProps = {
    isOpen: boolean;
    icon: IconComponent;
    label: ReactNode;
    onOpen: () => void;
    children: ReactNode;
    'data-testid'?: string;
};

/** A card of the asset page's right column. Folded, it is a 56px bar with its icon and name. */
export const AssetSideCard = ({
    isOpen,
    icon,
    label,
    onOpen,
    children,
    'data-testid': dataTest,
}: AssetSideCardProps) => (
    <Card $isOpen={isOpen} data-testid={dataTest}>
        {!isOpen && (
            <FoldedBar
                type="button"
                aria-expanded={false}
                onClick={onOpen}
                data-testid={dataTest === undefined ? undefined : `${dataTest}/bar`}
            >
                <Icon as={icon} size={20} intent="neutral" priority="secondary" />
                <Text typographyStyle="body-md-strong">{label}</Text>
            </FoldedBar>
        )}
        <Content $isOpen={isOpen}>{children}</Content>
    </Card>
);
