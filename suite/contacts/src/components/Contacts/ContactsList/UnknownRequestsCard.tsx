import { useState } from 'react';
import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { type ContactsRootState } from '@suite-common/contacts';
import { type DeviceRootState } from '@suite-common/device';
import { Card, Column, H3, Text } from '@trezor/components';
import { type StaticSessionId } from '@trezor/connect';

import { selectPendingContactAddressRequests } from '../../../contactsSelectors';
import { AddressRequestRow } from '../MessagingCard/AddressRequestRow/AddressRequestRow';

export type UnknownRequestsCardProps = {
    staticSessionId: StaticSessionId;
    /** Their requests wait in each contact's detail instead. */
    contactNpubs: string[];
};

/** Address requests from npubs that are not the wallet's contacts; hidden while there are none. */
export const UnknownRequestsCard = ({
    staticSessionId,
    contactNpubs,
}: UnknownRequestsCardProps) => {
    const pendingRequests = useSelector((state: ContactsRootState & DeviceRootState) =>
        selectPendingContactAddressRequests(state),
    );
    const [sentAddress, setSentAddress] = useState<string>();

    const unknownRequests = pendingRequests.filter(request => !contactNpubs.includes(request.npub));

    if (unknownRequests.length === 0 && sentAddress === undefined) {
        return null;
    }

    return (
        <Card data-testid="@contacts/unknown-requests">
            <Column gap={12} alignItems="stretch">
                <H3>
                    <Translation id="TR_CONTACTS_UNKNOWN_REQUESTS_TITLE" />
                </H3>
                {sentAddress !== undefined && (
                    <Text typographyStyle="body-sm" intent="brand" wordBreak="break-all">
                        <Translation
                            id="TR_CONTACTS_REQUEST_SENT"
                            values={{ address: sentAddress }}
                        />
                    </Text>
                )}
                <Column gap={12} alignItems="stretch" hasDivider>
                    {unknownRequests.map(request => (
                        <AddressRequestRow
                            key={`${request.npub}-${request.slip44}`}
                            staticSessionId={staticSessionId}
                            npub={request.npub}
                            slip44={request.slip44}
                            onSent={setSentAddress}
                        />
                    ))}
                </Column>
            </Column>
        </Card>
    );
};
