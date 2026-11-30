import { type ReactNode } from 'react';

import { Translation } from '@suite/intl';
import { Badge, type BadgeIntent, Row } from '@trezor/components';

type DebugOnlyBadgeProps = {
    children?: ReactNode;
    intent?: BadgeIntent;
};

export const DebugOnlyBadge = ({ children, intent = 'warning' }: DebugOnlyBadgeProps) => (
    <Row gap={8}>
        {children}
        <Badge intent={intent} size="small">
            <Translation id="TR_DEBUG_ONLY" />
        </Badge>
    </Row>
);
