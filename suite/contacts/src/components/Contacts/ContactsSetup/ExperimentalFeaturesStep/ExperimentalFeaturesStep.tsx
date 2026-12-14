import { useSelector } from 'react-redux';

import { Translation, type TranslationKey } from '@suite/intl';
import { enableContactsExperimentalFeaturesThunk } from '@suite-common/contacts';
import { Button, Column, Paragraph, StepList, Text } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import {
    CONTACTS_EXPERIMENTAL_FEATURES_STEP_STATUS,
    type ContactsExperimentalFeaturesStepState,
    selectContactsExperimentalFeaturesStepState,
} from '../../../../contactsSetupSelectors';
import { ContactsErrorMessage } from '../../ContactsErrorMessage';
import { useContactsAction } from '../../useContactsAction';
import { STEP_LIST_ITEM_STATES } from '../stepListItemStates';

const STATUS_MESSAGES: Record<ContactsExperimentalFeaturesStepState, TranslationKey> = {
    done: 'TR_CONTACTS_SETUP_EXPERIMENTAL_DONE',
    'turn-on': 'TR_CONTACTS_SETUP_EXPERIMENTAL_OFF',
    'needs-device': 'TR_CONTACTS_ERROR_NO_DEVICE',
    unsupported: 'TR_CONTACTS_SETUP_EXPERIMENTAL_UNSUPPORTED',
};

/**
 * The Trezor keeps the contacts' names in its WARD, whose messages are experimental. Connect reads
 * the features again after the change, so the step turns done by itself.
 */
export const ExperimentalFeaturesStep = () => {
    const stepState = useSelector(selectContactsExperimentalFeaturesStepState);
    const { dispatch } = useServices(injectDispatch);
    const turnOn = useContactsAction(() =>
        dispatch(enableContactsExperimentalFeaturesThunk()).unwrap(),
    );

    const status = CONTACTS_EXPERIMENTAL_FEATURES_STEP_STATUS[stepState];

    return (
        <StepList.Item
            title={<Translation id="TR_CONTACTS_SETUP_EXPERIMENTAL_TITLE" />}
            state={STEP_LIST_ITEM_STATES[status]}
            data-testid="@contacts/setup/experimental-features"
        >
            <Column gap={8} alignItems="flex-start">
                <Paragraph typographyStyle="body-sm" intent="neutral" priority="secondary">
                    <Translation id="TR_CONTACTS_SETUP_EXPERIMENTAL_DESCRIPTION" />
                </Paragraph>
                <Text
                    typographyStyle="body-sm"
                    intent={status === 'blocked' ? 'warning' : undefined}
                    data-testid="@contacts/setup/experimental-features/status"
                >
                    <Translation id={STATUS_MESSAGES[stepState]} />
                </Text>
                {status === 'todo' && (
                    <Button
                        size="small"
                        isLoading={turnOn.isRunning}
                        onClick={turnOn.run}
                        data-testid="@contacts/setup/experimental-features/turn-on"
                    >
                        <Translation id="TR_CONTACTS_SETUP_EXPERIMENTAL_TURN_ON" />
                    </Button>
                )}
                {status === 'todo' && turnOn.error !== undefined && (
                    <Text
                        typographyStyle="body-sm"
                        intent="critical"
                        data-testid="@contacts/setup/experimental-features/error"
                    >
                        <ContactsErrorMessage error={turnOn.error} />
                    </Text>
                )}
            </Column>
        </StepList.Item>
    );
};
