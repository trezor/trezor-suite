import { EventType } from '../constants';
import type { AttributeDef, EventDef } from '../eventDefinition';

type Attributes = {
    action: AttributeDef<
        'join' | 'cancel-join' | 'copy-link' | 'copy-voucher' | 'load-rewards' | 'leave'
    >;
};

export const promoReferAFriendEvent: EventDef<Attributes, EventType.PromoReferAFriend> = {
    name: EventType.PromoReferAFriend,
    descriptionTrigger: 'User completes joining or interacts with the Refer a Friend program',
    changelog: [
        { version: '26.12.0', notes: 'added to desktop and web' },
        { version: '26.12.1', notes: 'added to mobile' },
    ],
    attributes: {
        action: {
            description:
                '`join` when the referral link becomes available after joining, `cancel-join` when the user cancels the device confirmation while joining, `copy-link` when selecting Copy link, `copy-voucher` when selecting the copy icon next to a voucher or Copy voucher code in Voucher details, `load-rewards` when clicking Load rewards (or Connect on mobile) to load the rewards of a joined wallet whose key is missing, or `leave` when leaving the program succeeds.',
            changelog: [{ version: '26.12.0', notes: 'added' }],
        },
    },
};
