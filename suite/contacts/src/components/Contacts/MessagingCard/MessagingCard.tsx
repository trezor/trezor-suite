import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { type ContactsRootState, selectContactsMessaging } from '@suite-common/contacts';
import { selectDeviceStaticSessionId } from '@suite-common/device';
import { Button, Card, Column, H3, Paragraph, Text } from '@trezor/components';

import { usePublishMessagingKey } from './usePublishMessagingKey';
import { ContactsErrorMessage } from '../ContactsErrorMessage';

/**
 * Whether contacts can reach the wallet over nostr relays: the relays it is connected to and its
 * published messaging key. The requests themselves wait in the contacts list and its details.
 */
export const MessagingCard = () => {
    const staticSessionId = useSelector(selectDeviceStaticSessionId);
    const messaging = useSelector((state: ContactsRootState) =>
        staticSessionId ? selectContactsMessaging(state, staticSessionId) : undefined,
    );
    // The inbox itself is kept open by ContactsInboxKeeper in the sidebar, for the whole app.
    const publishMessagingKey = usePublishMessagingKey();

    return (
        <Card data-testid="@contacts/messaging">
            <Column gap={12} alignItems="stretch">
                <H3>
                    <Translation id="TR_CONTACTS_REACHABILITY_TITLE" />
                </H3>
                <Paragraph typographyStyle="body-sm" intent="neutral" priority="secondary">
                    <Translation id="TR_CONTACTS_MESSAGING_DESCRIPTION" />
                </Paragraph>

                {messaging === undefined && (
                    <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                        <Translation id="TR_CONTACTS_MESSAGING_CONNECTING" />
                    </Text>
                )}
                {messaging !== undefined && (
                    <Text
                        typographyStyle="body-sm"
                        intent={messaging.connectedRelayCount > 0 ? 'neutral' : 'warning'}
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
                            isLoading={publishMessagingKey.isPublishing}
                            onClick={publishMessagingKey.publish}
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
                {publishMessagingKey.error !== undefined && (
                    <Text typographyStyle="body-sm" intent="critical">
                        <ContactsErrorMessage error={publishMessagingKey.error} />
                    </Text>
                )}
            </Column>
        </Card>
    );
};
