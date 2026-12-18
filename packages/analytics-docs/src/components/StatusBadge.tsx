import type { EventStatus } from '@suite-common/analytics';
import { Badge, Tooltip } from '@trezor/components';

import { statusBadgeConfig, statusLabels } from '../statusConfig';

type StatusBadgeProps = {
    status: EventStatus;
};

export const StatusBadge = ({ status }: StatusBadgeProps) => {
    const config = statusBadgeConfig[status];
    if (!config) return null;

    return (
        <Tooltip content={config.tooltip}>
            <Badge intent={config.intent} size="small" iconLeft={config.icon}>
                {statusLabels[status]}
            </Badge>
        </Tooltip>
    );
};
