import { type StepListItemState } from '@trezor/components';

import { type ContactsSetupStepStatus } from '../../../contactsSetupSelectors';

/** A step the user cannot do from Suite gets no highlight; one that waits on something is dimmed. */
export const STEP_LIST_ITEM_STATES: Record<ContactsSetupStepStatus, StepListItemState> = {
    done: 'done',
    todo: 'active',
    blocked: 'default',
    waiting: 'pending',
};
