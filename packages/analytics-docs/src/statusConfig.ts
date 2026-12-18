import type { EventStatus } from '@suite-common/analytics';
import type { BadgeIntent } from '@trezor/components';
import { ArchiveIcon } from '@trezor/icons';

export const statusLabels: Record<EventStatus, string> = {
    active: 'Active',
    deprecated: 'Deprecated',
};

type StatusBadgeConfig = {
    intent: BadgeIntent;
    icon: typeof ArchiveIcon;
    tooltip: string;
};

export const statusBadgeConfig: Record<EventStatus, StatusBadgeConfig | null> = {
    active: null,
    deprecated: {
        intent: 'critical',
        icon: ArchiveIcon,
        tooltip: 'The app no longer reports this event. Kept to document historical data.',
    },
};
