import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import {
    type ContactsRootState,
    publishContactsHotKeyThunk,
    retryContactsMessaging,
    selectContactsMessaging,
    selectContactsMessagingError,
} from '@suite-common/contacts';
import { selectDeviceStaticSessionId } from '@suite-common/device';
import { Button, Card, Column, H3, Paragraph, Text } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { ContactsErrorMessage } from '../ContactsErrorMessage';
import { useContactsAction } from '../useContactsAction';

/**
 * Whether contacts can reach the wallet over nostr relays: the relays it is connected to and its
 * published messaging key. The requests themselves wait in the contacts list and its details.
 */
export const MessagingCard = () => {
    const staticSessionId = useSelector(selectDeviceStaticSessionId);
    const messaging = useSelector((state: ContactsRootState) =>
        staticSessionId ? selectContactsMessaging(state, staticSessionId) : undefined,
    );
    const messagingError = useSelector((state: ContactsRootState) =>
        staticSessionId ? selectContactsMessagingError(state, staticSessionId) : undefined,
    );
    const { dispatch } = useServices(injectDispatch);
    const publishMessagingKey = useContactsAction(() =>
        dispatch(publishContactsHotKeyThunk()).unwrap(),
    );

    // ContactsInboxKeeper in the sidebar keeps the inbox open for the whole app, so it starts it
    // again, not this card.
    const retry = () => {
        if (staticSessionId !== null) {
            dispatch(retryContactsMessaging({ staticSessionId }));
        }
    };

    return (
        <Card data-testid="@contacts/messaging">
            <Column gap={12} alignItems="stretch">
                <H3>
                    <Translation id="TR_CONTACTS_REACHABILITY_TITLE" />
                </H3>
                <Paragraph typographyStyle="body-sm" intent="neutral" priority="secondary">
                    <Translation id="TR_CONTACTS_MESSAGING_DESCRIPTION" />
                </Paragraph>

                {messaging === undefined && messagingError === undefined && (
                    <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                        <Translation id="TR_CONTACTS_MESSAGING_CONNECTING" />
                    </Text>
                )}
                {messagingError !== undefined && (
                    <Column gap={8} alignItems="flex-start">
                        <Text
                            typographyStyle="body-sm"
                            intent="critical"
                            data-testid="@contacts/messaging/error"
                        >
                            <ContactsErrorMessage error={messagingError} />
                        </Text>
                        <Button
                            size="small"
                            onClick={retry}
                            data-testid="@contacts/messaging/retry"
                        >
                            <Translation id="TR_TRY_AGAIN" />
                        </Button>
                    </Column>
                )}
                {messaging !== undefined && (
                    <Text
                        typographyStyle="body-sm"
                        intent="neutral"
                        priority={messaging.connectedRelayCount > 0 ? 'primary' : 'secondary'}
                        data-testid="@contacts/messaging/relays"
                    >
                        <Translation
                            id="TR_CONTACTS_MESSAGING_RELAYS"
                            values={{
                                connected: messaging.connectedRelayCount,
                                total: messaging.relayCount,
                            }}
                        />
                    </Text>
                )}

                {messaging?.isHotKeyAttested === false && (
                    <Column gap={8} alignItems="flex-start">
                        <Text typographyStyle="body-sm" intent="warning">
                            <Translation id="TR_CONTACTS_MESSAGING_KEY_MISSING" />
                        </Text>
                        <Button
                            size="small"
                            isLoading={publishMessagingKey.isRunning}
                            onClick={publishMessagingKey.run}
                            data-testid="@contacts/messaging/publish-key"
                        >
                            <Translation id="TR_CONTACTS_MESSAGING_KEY_PUBLISH" />
                        </Button>
                    </Column>
                )}
                {messaging?.isHotKeyAttested === true && (
                    <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                        <Translation id="TR_CONTACTS_MESSAGING_KEY_PUBLISHED" />
                    </Text>
                )}
                {messaging?.isHotKeyAttested === false &&
                    publishMessagingKey.error !== undefined && (
                        <Text typographyStyle="body-sm" intent="critical">
                            <ContactsErrorMessage error={publishMessagingKey.error} />
                        </Text>
                    )}
            </Column>
        </Card>
    );
};
