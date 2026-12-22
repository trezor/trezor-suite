import { useSelector } from 'react-redux';

import { type ContactsRootState, selectContactsMessaging } from '@suite-common/contacts';
import { getNetwork } from '@suite-common/wallet-config';
import { Button, Column, Row, Text } from '@trezor/components';
import { type StaticSessionId } from '@trezor/connect';

import { useRequestContactAddress } from './useRequestContactAddress';
import { selectContactsNetworks } from '../../../../../contactsSelectors';
import { ContactsErrorMessage } from '../../../ContactsErrorMessage';

export type RequestAddressButtonsProps = {
    staticSessionId: StaticSessionId;
    contactId: string;
    name: string;
};

/** Asks the contact for an address over the relays, one button per network the wallet has. */
export const RequestAddressButtons = ({
    staticSessionId,
    contactId,
    name,
}: RequestAddressButtonsProps) => {
    const isHotKeyAttested = useSelector(
        (state: ContactsRootState) =>
            selectContactsMessaging(state, staticSessionId)?.isHotKeyAttested,
    );
    const networks = useSelector(selectContactsNetworks);
    const { pendingSlip44, outcome, request } = useRequestContactAddress(contactId);

    const hasManyNetworks = networks.length > 1;
    // Off until the relays said whether contacts find the wallet's messaging key (also while the
    // inbox is not open); until then a request can only fail.
    const isHotKeyChecked = isHotKeyAttested !== undefined;

    return (
        <Column gap={4} alignItems="flex-end">
            <Row gap={8} flexWrap="wrap">
                {networks.map(({ slip44, networkSymbol }) => (
                    <Button
                        key={slip44}
                        size="small"
                        priority="secondary"
                        isLoading={pendingSlip44 === slip44}
                        isDisabled={!isHotKeyChecked || pendingSlip44 !== undefined}
                        onClick={() => request(slip44)}
                        data-testid={`@contacts/contact/${name}/request-address`}
                    >
                        {hasManyNetworks
                            ? `Request ${getNetwork(networkSymbol).name} address`
                            : 'Request address'}
                    </Button>
                ))}
            </Row>
            {outcome?.type === 'sent' && (
                <Text typographyStyle="body-sm" intent="brand">
                    {`Request sent. The addresses show up here once ${name} sends them.`}
                </Text>
            )}
            {outcome?.type === 'error' && (
                <Text typographyStyle="body-sm" intent="critical">
                    <ContactsErrorMessage error={outcome.error} />
                </Text>
            )}
        </Column>
    );
};
