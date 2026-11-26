import { type ReactNode } from 'react';

import styled from 'styled-components';

import { Tooltip } from '@trezor/components';

// Browsers underline an abbreviation with a title. We draw the underline here because Suite supplies the tooltip.
const Abbr = styled.abbr`
    cursor: help;
    text-decoration: underline dotted ${({ theme }) => theme.contentSecondary};
    text-decoration-thickness: 1px;
    text-underline-offset: 3px;
`;

type EarnRateTooltipProps = {
    children: ReactNode;
    content: ReactNode;
    onVisibilityChange?: (open: boolean) => void;
    'data-testid'?: string;
};

export const EarnRateTooltip = ({
    children,
    content,
    onVisibilityChange,
    ...triggerProps
}: EarnRateTooltipProps) => (
    <Tooltip
        as="span"
        tabIndex={0}
        onVisibilityChange={onVisibilityChange}
        display="inline-flex"
        content={content}
        tooltipMaxWidth={600}
    >
        <Abbr {...triggerProps}>{children}</Abbr>
    </Tooltip>
);
