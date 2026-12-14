import { useSelector } from 'react-redux';

import { Translation, type TranslationKey } from '@suite/intl';
import {
    type ContactsRootState,
    publishContactsHotKeyThunk,
    retryContactsMessaging,
    selectContactsMessagingError,
} from '@suite-common/contacts';
import { selectDeviceStaticSessionId } from '@suite-common/device';
import { Button, Column, Paragraph, StepList, Text } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import {
    CONTACTS_MESSAGING_KEY_STEP_STATUS,
    type ContactsMessagingKeyStepState,
    selectContactsMessagingKeyStepState,
} from '../../../../contactsSetupSelectors';
import { ContactsErrorMessage } from '../../ContactsErrorMessage';
import { useContactsAction } from '../../useContactsAction';
import { STEP_LIST_ITEM_STATES } from '../stepListItemStates';

const STATUS_MESSAGES: Record<ContactsMessagingKeyStepState, TranslationKey> = {
    published: 'TR_CONTACTS_MESSAGING_KEY_PUBLISHED',
    publish: 'TR_CONTACTS_SETUP_KEY_MISSING',
    failed: 'TR_CONTACTS_SETUP_KEY_FAILED',
    'needs-device': 'TR_CONTACTS_ERROR_NO_DEVICE',
    reading: 'TR_CONTACTS_MESSAGING_CONNECTING',
    'no-relay': 'TR_CONTACTS_SETUP_KEY_NO_RELAY',
    checking: 'TR_CONTACTS_SETUP_KEY_CHECKING',
};

/**
 * Contacts reach the wallet only once its messaging key is published. Nothing else waits for it,
 * so the step explains what publishing shows on the Trezor and leaves the choice to the user.
 */
export const MessagingKeyStep = () => {
    const stepState = useSelector(selectContactsMessagingKeyStepState);
    const staticSessionId = useSelector(selectDeviceStaticSessionId);
    const messagingError = useSelector((state: ContactsRootState) =>
        staticSessionId ? selectContactsMessagingError(state, staticSessionId) : undefined,
    );
    const { dispatch } = useServices(injectDispatch);
    const publish = useContactsAction(() => dispatch(publishContactsHotKeyThunk()).unwrap());

    // ContactsInboxKeeper owns the inbox, so it starts it again, not this step.
    const retry = () => {
        if (staticSessionId !== null) {
            dispatch(retryContactsMessaging({ staticSessionId }));
        }
    };

    const status = CONTACTS_MESSAGING_KEY_STEP_STATUS[stepState];
    // A publish error shows only next to the button it came from.
    const publishError = stepState === 'publish' ? publish.error : undefined;
    const error = stepState === 'failed' ? messagingError : publishError;

    return (
        <StepList.Item
            title={<Translation id="TR_CONTACTS_SETUP_KEY_TITLE" />}
            state={STEP_LIST_ITEM_STATES[status]}
            isLoading={stepState === 'reading' || stepState === 'checking'}
            data-testid="@contacts/setup/messaging-key"
        >
            <Column gap={8} alignItems="flex-start">
                <Paragraph typographyStyle="body-sm" intent="neutral" priority="secondary">
                    <Translation id="TR_CONTACTS_SETUP_KEY_DESCRIPTION" />
                </Paragraph>
                <Text
                    typographyStyle="body-sm"
                    intent={status === 'blocked' ? 'warning' : undefined}
                    data-testid="@contacts/setup/messaging-key/status"
                >
                    <Translation id={STATUS_MESSAGES[stepState]} />
                </Text>
                {stepState === 'publish' && (
                    <>
                        <Paragraph typographyStyle="body-sm" intent="neutral" priority="secondary">
                            <Translation id="TR_CONTACTS_SETUP_KEY_PUBLISH_NOTE" />
                        </Paragraph>
                        <Button
                            size="small"
                            isLoading={publish.isRunning}
                            onClick={publish.run}
                            data-testid="@contacts/setup/messaging-key/publish"
                        >
                            <Translation id="TR_CONTACTS_MESSAGING_KEY_PUBLISH" />
                        </Button>
                    </>
                )}
                {stepState === 'failed' && (
                    <Button
                        size="small"
                        onClick={retry}
                        data-testid="@contacts/setup/messaging-key/retry"
                    >
                        <Translation id="TR_TRY_AGAIN" />
                    </Button>
                )}
                {error !== undefined && (
                    <Text
                        typographyStyle="body-sm"
                        intent="critical"
                        data-testid="@contacts/setup/messaging-key/error"
                    >
                        <ContactsErrorMessage error={error} />
                    </Text>
                )}
            </Column>
        </StepList.Item>
    );
};
