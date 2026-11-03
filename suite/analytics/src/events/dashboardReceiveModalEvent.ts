import type { AttributeDef, EventDef } from '@suite-common/analytics';

import { EventType } from '../constants';

export type DashboardReceiveModalEventSource = 'empty-wallet' | 'asset-header';

type Attributes = {
    source: AttributeDef<DashboardReceiveModalEventSource>;
};

export const dashboardReceiveModalEvent: EventDef<Attributes, EventType.DashboardReceiveModal> = {
    name: EventType.DashboardReceiveModal,
    descriptionTrigger: 'User clicks on Receive button from dashboard',
    changelog: [{ version: '25.10.0', notes: 'added' }],

    attributes: {
        source: {
            changelog: [
                { version: '26.3.0', notes: 'added' },
                { version: '26.11.0', notes: 'added `asset-header` value' },
                {
                    version: '27.1.0',
                    notes: 'removed `page-header` value, the dashboard header reports `navigate/flow` instead',
                },
            ],
            description:
                'Where the receive modal was opened from: `empty-wallet` from empty wallet state, `asset-header` from the asset detail page header button',
        },
    },
};
