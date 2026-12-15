import type { AttributeDef, EventDef } from '@suite-common/analytics';

import { EventType } from '../constants';

type ReceiveQRCodeAction = 'copy' | 'save' | 'share';

type Attributes = {
    action: AttributeDef<ReceiveQRCodeAction>;
};

export const receiveQRCodeActionEvent: EventDef<Attributes, EventType.ReceiveQRCodeAction> = {
    name: EventType.ReceiveQRCodeAction,
    descriptionTrigger:
        'User copies or saves a receive address QR code image, or opens the share sheet for it',
    changelog: [
        { version: '26.8.1', notes: 'added' },
        {
            version: '27.1.1',
            notes: '`share` is reported when the share sheet opens, including when the user dismisses it',
        },
    ],
    attributes: {
        action: {
            description:
                'The QR code image action: `copy`, `save`, or `share` (share sheet opened, also when dismissed)',
            changelog: [
                { version: '26.8.1', notes: 'added' },
                { version: '27.1.1', notes: '`share` no longer means the image was shared' },
            ],
        },
    },
};
