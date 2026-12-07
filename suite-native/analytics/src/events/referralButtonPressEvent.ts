import type { EventDef } from '@suite-common/analytics';

import { EventType } from '../constants';

type Attributes = Record<never, never>;

export const referralButtonPressEvent: EventDef<Attributes, EventType.ReferralButtonPress> = {
    name: EventType.ReferralButtonPress,
    description: 'Legacy event retained for older Suite builds.',
    descriptionTrigger: 'User presses the referral button from the home screen',
    changelog: [
        { version: '25.11.1', notes: 'added' },
        { version: '26.12.1', notes: 'legacy; referral button reporting was removed' },
    ],
    attributes: {},
};
