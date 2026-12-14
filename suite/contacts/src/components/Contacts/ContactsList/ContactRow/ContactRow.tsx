import { useState } from 'react';
import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import {
    type ContactsRootState,
    selectContactWardStatus,
    shortenNpub,
} from '@suite-common/contacts';
import { type DeviceRootState } from '@suite-common/device';
import { type SuiteSyncDataRootState } from '@suite-common/suite-sync';
import { Badge, Card, Column, Row, Text } from '@trezor/components';
import { type StaticSessionId } from '@trezor/connect';

import { ContactDetailModal } from './ContactDetailModal';
import {
    selectContactUnspentAddressCount,
    selectPendingContactAddressRequests,
} from '../../../../contactsSelectors';

export type ContactRowProps = {
    staticSessionId: StaticSessionId;
    npub: string;
    name: string;
};

/** A contact at a glance; a click opens its detail with the requests and the actions. */
export const ContactRow = ({ staticSessionId, npub, name }: ContactRowProps) => {
    const wardStatus = useSelector((state: ContactsRootState) =>
        selectContactWardStatus(state, staticSessionId, npub),
    );
    const unspentAddressCount = useSelector((state: SuiteSyncDataRootState) =>
        selectContactUnspentAddressCount(state, { staticSessionId, npub }),
    );
    const hasPendingRequest = useSelector((state: ContactsRootState & DeviceRootState) =>
        selectPendingContactAddressRequests(state).some(request => request.npub === npub),
    );
    const [isDetailOpen, setIsDetailOpen] = useState(false);

    return (
        <>
            {/* The modal stays outside the card: its clicks would bubble to the card's onClick. */}
            <Card
                paddingType="small"
                onClick={() => setIsDetailOpen(true)}
                data-testid={`@contacts/contact/${name}`}
            >
                <Row gap={8} justifyContent="space-between" flexWrap="wrap">
                    <Column alignItems="flex-start">
                        <Text typographyStyle="body-md-strong">{name}</Text>
                        <Text
                            isMonospaced
                            typographyStyle="body-xs"
                            intent="neutral"
                            priority="secondary"
                        >
                            {shortenNpub(npub)}
                        </Text>
                        <Text typographyStyle="body-xs" intent="neutral" priority="secondary">
                            <Translation
                                id="TR_CONTACTS_ADDRESSES_TO_PAY"
                                values={{ count: unspentAddressCount }}
                            />
                        </Text>
                    </Column>
                    <Row gap={8} flexWrap="wrap">
                        {hasPendingRequest && (
                            <Badge intent="critical">
                                <Translation id="TR_CONTACTS_ASKS_FOR_ADDRESS" />
                            </Badge>
                        )}
                        {wardStatus === 'queued' && (
                            <Badge intent="warning">
                                <Translation id="TR_CONTACTS_STATUS_QUEUED" />
                            </Badge>
                        )}
                        {wardStatus === 'written' && (
                            <Badge intent="brand">
                                <Translation id="TR_CONTACTS_STATUS_WRITTEN" />
                            </Badge>
                        )}
                    </Row>
                </Row>
            </Card>

            {isDetailOpen && (
                <ContactDetailModal
                    staticSessionId={staticSessionId}
                    npub={npub}
                    name={name}
                    onClose={() => setIsDetailOpen(false)}
                />
            )}
        </>
    );
};
