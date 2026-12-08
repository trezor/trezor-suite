import type { EventDef } from '@suite-common/analytics';

import { EventType } from '../constants';

type Attributes = Record<never, never>;

/** @deprecated The app no longer reports this event. Kept to document historical data. */
export const demoAccountQuestionnaireStartEvent: EventDef<
    Attributes,
    EventType.DemoAccountQuestionnaireStart
> = {
    name: EventType.DemoAccountQuestionnaireStart,
    status: 'deprecated',
    descriptionTrigger:
        'User clicks `Sure, continue` to proceed with the demo account questionnaire and start accessing the app',
    changelog: [
        { version: '25.12.1', notes: 'added' },
        { version: '27.1.1', notes: 'deprecated; the demo account questionnaire was removed' },
    ],
    attributes: {},
};
