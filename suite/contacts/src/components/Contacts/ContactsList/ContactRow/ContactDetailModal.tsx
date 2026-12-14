import { useState } from 'react';
import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import {
    type ContactsRootState,
    selectContactWardStatus,
    selectIsContactsWardEnabled,
} from '@suite-common/contacts';
import { type DeviceRootState } from '@suite-common/device';
import { type SuiteSyncDataRootState } from '@suite-common/suite-sync';
import { Badge, Button, Column, H4, Modal, Row, Text } from '@trezor/components';
import { type StaticSessionId } from '@trezor/connect';

import { RequestAddressButtons } from './RequestAddressButtons/RequestAddressButtons';
import { type ContactRowAction, useContactRowActions } from './useContactRowActions';
import { type AnswerAddressRequestResult } from '../../../../answerAddressRequestThunk';
import {
    type ContactUnpaidSentAddressCountRootState,
    selectContactSentAddressCount,
    selectContactUnpaidSentAddressCount,
    selectContactUnspentAddressCount,
    selectPendingContactAddressRequests,
} from '../../../../contactsSelectors';
import { AddressesSentMessage } from '../../AddressesSentMessage';
import { ContactsErrorMessage } from '../../ContactsErrorMessage';
import { AddressRequestRow } from '../../MessagingCard/AddressRequestRow/AddressRequestRow';

export type ContactDetailModalProps = {
    staticSessionId: StaticSessionId;
    npub: string;
    name: string;
    onClose: () => void;
};

/** One contact: its full contact ID, what it asks of this wallet, and every action on it. */
export const ContactDetailModal = ({
    staticSessionId,
    npub,
    name,
    onClose,
}: ContactDetailModalProps) => {
    const wardStatus = useSelector((state: ContactsRootState) =>
        selectContactWardStatus(state, staticSessionId, npub),
    );
    const unspentAddressCount = useSelector((state: SuiteSyncDataRootState) =>
        selectContactUnspentAddressCount(state, { staticSessionId, npub }),
    );
    const sentAddressCount = useSelector((state: SuiteSyncDataRootState) =>
        selectContactSentAddressCount(state, staticSessionId, npub),
    );
    const unpaidSentAddressCount = useSelector((state: ContactUnpaidSentAddressCountRootState) =>
        selectContactUnpaidSentAddressCount(state, staticSessionId, npub),
    );
    const pendingRequests = useSelector((state: ContactsRootState & DeviceRootState) =>
        selectPendingContactAddressRequests(state),
    );
    const isContactsWardEnabled = useSelector(selectIsContactsWardEnabled);
    const [sent, setSent] = useState<AnswerAddressRequestResult>();
    const { pendingAction, outcome, run } = useContactRowActions(npub);

    const requests = pendingRequests.filter(request => request.npub === npub);
    const isBusy = pendingAction !== undefined;
    // Each action asks the Trezor for a WARD message, which it refuses with experimental features
    // off; the contacts list says so.
    const getButtonProps = (action: ContactRowAction) => ({
        size: 'small' as const,
        isLoading: pendingAction === action,
        isDisabled: !isContactsWardEnabled || (isBusy && pendingAction !== action),
        onClick: () => run(action),
    });

    return (
        <Modal
            heading={name}
            width={600}
            onCancel={isBusy ? undefined : onClose}
            isBackdropCancelable={!isBusy}
            data-testid={`@contacts/detail/${name}`}
            bottomContent={
                <Modal.Button
                    intent="neutral"
                    priority="secondary"
                    isDisabled={isBusy}
                    onClick={onClose}
                >
                    <Translation id="TR_CLOSE" />
                </Modal.Button>
            }
        >
            <Column gap={20} alignItems="stretch">
                <Column gap={8} alignItems="flex-start">
                    <Text isMonospaced typographyStyle="body-sm" wordBreak="break-all">
                        {npub}
                    </Text>
                    <Row gap={8} flexWrap="wrap">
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
                        <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                            <Translation
                                id="TR_CONTACTS_ADDRESSES_TO_PAY"
                                values={{ count: unspentAddressCount }}
                            />
                        </Text>
                    </Row>
                    <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                        <Translation
                            id="TR_CONTACTS_ADDRESSES_GIVEN"
                            values={{
                                sentCount: sentAddressCount,
                                unpaidCount: unpaidSentAddressCount,
                            }}
                        />
                    </Text>
                </Column>

                {requests.length > 0 && (
                    <Column gap={12} alignItems="stretch">
                        <H4>
                            <Translation id="TR_CONTACTS_ASKS_FOR_ADDRESS" />
                        </H4>
                        {requests.map(request => (
                            <AddressRequestRow
                                key={`${request.npub}-${request.slip44}`}
                                staticSessionId={staticSessionId}
                                npub={request.npub}
                                slip44={request.slip44}
                                onSent={setSent}
                                isSenderShown={false}
                            />
                        ))}
                    </Column>
                )}
                {sent !== undefined && (
                    <Text typographyStyle="body-sm" intent="brand">
                        <AddressesSentMessage result={sent} />
                    </Text>
                )}

                <Row gap={8} flexWrap="wrap" alignItems="flex-start">
                    <RequestAddressButtons
                        staticSessionId={staticSessionId}
                        npub={npub}
                        name={name}
                    />
                    <Button priority="secondary" {...getButtonProps('show')}>
                        <Translation id="TR_CONTACTS_SHOW_ON_TREZOR" />
                    </Button>
                    <Button intent="critical" priority="secondary" {...getButtonProps('remove')}>
                        <Translation id="TR_CONTACTS_REMOVE" />
                    </Button>
                </Row>

                {outcome?.type === 'error' && (
                    <Text typographyStyle="body-sm" intent="critical">
                        <ContactsErrorMessage error={outcome.error} />
                    </Text>
                )}
                {/* A write of another contact may publish the queue in the meantime. */}
                {outcome?.type === 'queued' && wardStatus === 'queued' && (
                    <Text typographyStyle="body-sm" intent="warning">
                        <Translation id="TR_CONTACTS_RESULT_QUEUED" />
                    </Text>
                )}
            </Column>
        </Modal>
    );
};
