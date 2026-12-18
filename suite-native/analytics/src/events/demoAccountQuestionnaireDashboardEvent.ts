import type { EventDef } from '@suite-common/analytics';

import { EventType } from '../constants';

type Attributes = Record<never, never>;

/** @deprecated The app no longer reports this event. Kept to document historical data. */
export const demoAccountQuestionnaireDashboardEvent: EventDef<
    Attributes,
    EventType.DemoAccountQuestionnaireDashboard
> = {
    name: EventType.DemoAccountQuestionnaireDashboard,
    status: 'deprecated',
    descriptionTrigger:
        "User clicks on `I don't have a Trezor` button on the dashboard to start the demo account questionnaire",
    changelog: [
        { version: '25.12.1', notes: 'added' },
        { version: '27.1.1', notes: 'deprecated; the demo account questionnaire was removed' },
    ],
    attributes: {},
};
