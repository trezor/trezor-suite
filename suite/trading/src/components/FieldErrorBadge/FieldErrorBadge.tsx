import styled from 'styled-components';

import { Badge, type BadgeProps, commonFocusStyles } from '@trezor/components';
import { getBorderRadiusCssValue } from '@trezor/theme';

const BadgeButton = styled.button`
    display: inline-flex;
    padding: 0;
    border: none;
    border-radius: ${getBorderRadiusCssValue('full')};
    background: none;
    cursor: pointer;

    &:focus-visible {
        ${commonFocusStyles}
    }
`;

type FieldErrorBadgeProps = Pick<BadgeProps, 'data-testid'> & {
    errorMessage: string | undefined;
    onClick?: () => void;
};

export const FieldErrorBadge = ({
    errorMessage,
    onClick,
    'data-testid': dataTestId,
}: FieldErrorBadgeProps) => {
    if (!errorMessage) {
        return null;
    }

    const badge = (
        <Badge intent="critical" size="small" data-testid={dataTestId}>
            {errorMessage}
        </Badge>
    );

    if (!onClick) {
        return badge;
    }

    return (
        <BadgeButton type="button" onClick={onClick}>
            {badge}
        </BadgeButton>
    );
};
