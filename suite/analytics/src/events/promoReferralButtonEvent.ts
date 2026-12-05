import type { AttributeDef, EventDef } from '@suite-common/analytics';

import { EventType } from '../constants';

type Attributes = {
    hasAtLeastOneRememberedWallet: AttributeDef<boolean>;
};

/** @deprecated The app no longer reports this event. Kept to document historical data. */
export const promoReferralButtonEvent: EventDef<Attributes, EventType.PromoReferralButton> = {
    name: EventType.PromoReferralButton,
    status: 'deprecated',
    description: 'Deprecated event retained for older Suite builds.',
    descriptionTrigger:
        'User clicks the referral program promotion banner/button on the dashboard to view earning opportunities',
    changelog: [
        { version: '25.9.0', notes: 'added' },
        { version: '26.12.0', notes: 'deprecated; the dashboard referral button was removed' },
    ],
    attributes: {
        hasAtLeastOneRememberedWallet: {
            description:
                'Whether the user has at least one wallet saved/remembered (`true`) or no wallets are remembered (`false`)',
            changelog: [{ version: '25.9.0', notes: 'added' }],
        },
    },
};
