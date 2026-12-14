import { useState } from 'react';
import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { type ContactsRootState, selectContactsMessaging } from '@suite-common/contacts';
import { selectDeviceStaticSessionId } from '@suite-common/device';
import { Badge, Button, Column, Paragraph, Row, StepList, Text } from '@trezor/components';

import { RelaysForm } from './RelaysForm';
import { selectContactsRelayUrls } from '../../../../contactsSelectors';

/** Optional: the default relays work as long as each contact uses one of them too. */
export const RelaysStep = () => {
    const staticSessionId = useSelector(selectDeviceStaticSessionId);
    const messaging = useSelector((state: ContactsRootState) =>
        staticSessionId ? selectContactsMessaging(state, staticSessionId) : undefined,
    );
    const relayUrls = useSelector(selectContactsRelayUrls);
    const [isEditing, setIsEditing] = useState(false);

    const isRelayConnected = messaging !== undefined && messaging.connectedRelayCount > 0;

    return (
        <StepList.Item
            title={
                <Row gap={8}>
                    <Translation id="TR_CONTACTS_SETUP_RELAYS_TITLE" />
                    <Badge size="small">
                        <Translation id="TR_CONTACTS_SETUP_OPTIONAL" />
                    </Badge>
                </Row>
            }
            state={isRelayConnected ? 'done' : 'default'}
            data-testid="@contacts/setup/relays"
        >
            <Column gap={8} alignItems="flex-start">
                <Paragraph typographyStyle="body-sm" intent="neutral" priority="secondary">
                    <Translation id="TR_CONTACTS_SETUP_RELAYS_DESCRIPTION" />
                </Paragraph>
                {/* Each start of the inbox counts from 0 connected, so 0 is no fault yet. */}
                {messaging === undefined ? (
                    <Text
                        typographyStyle="body-sm"
                        intent="neutral"
                        priority="secondary"
                        data-testid="@contacts/setup/relays/status"
                    >
                        <Translation id="TR_CONTACTS_SETUP_RELAYS_WAITING" />
                    </Text>
                ) : (
                    <Text
                        typographyStyle="body-sm"
                        intent={isRelayConnected ? undefined : 'neutral'}
                        priority={isRelayConnected ? undefined : 'secondary'}
                        data-testid="@contacts/setup/relays/status"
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
                <Column gap={4} alignItems="flex-start" data-testid="@contacts/setup/relays/list">
                    {relayUrls.map(url => (
                        <Text
                            key={url}
                            isMonospaced
                            typographyStyle="body-sm"
                            wordBreak="break-all"
                        >
                            {url}
                        </Text>
                    ))}
                </Column>
                {isEditing ? (
                    <RelaysForm onDone={() => setIsEditing(false)} />
                ) : (
                    <Button
                        size="small"
                        priority="secondary"
                        onClick={() => setIsEditing(true)}
                        data-testid="@contacts/setup/relays/change"
                    >
                        <Translation id="TR_CONTACTS_SETUP_RELAYS_CHANGE" />
                    </Button>
                )}
            </Column>
        </StepList.Item>
    );
};
