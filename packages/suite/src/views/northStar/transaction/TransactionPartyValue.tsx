import { useSelector } from 'react-redux';

import { type AccountKey } from '@suite-common/wallet-types';
import { Column, Row, Text } from '@trezor/components';

import { type TransactionParty } from './transactionPanelUtils';
import { MultichainAccountTile } from '../common/MultichainAccountTile';
import {
    type MultichainAccountsRootState,
    selectMultichainAccountByAccountKey,
} from '../multichainAccounts/multichainAccountSelectors';

type TransactionPartyValueProps = {
    party: TransactionParty;
    accountKey: AccountKey;
    /** A Bitcoin account has many addresses, so its own side is named by the account alone. */
    isOwnAddressShown: boolean;
};

/** One end of a transaction. The user's own side carries the account's icon and name. */
export const TransactionPartyValue = ({
    party,
    accountKey,
    isOwnAddressShown,
}: TransactionPartyValueProps) => {
    const multichainAccount = useSelector((state: MultichainAccountsRootState) =>
        selectMultichainAccountByAccountKey(state).get(accountKey),
    );
    const isAddressShown = party.address !== undefined && (!party.isOwn || isOwnAddressShown);

    return (
        <Column gap={2} alignItems="flex-end">
            {party.isOwn && multichainAccount !== undefined && (
                <Row gap={6}>
                    <MultichainAccountTile
                        icon={multichainAccount.icon}
                        colour={multichainAccount.colour}
                        size={16}
                    />
                    <Text typographyStyle="body-sm-strong">{multichainAccount.name}</Text>
                </Row>
            )}
            {isAddressShown && (
                <Text typographyStyle="body-sm" overflowWrap="anywhere" align="end">
                    {party.address}
                </Text>
            )}
        </Column>
    );
};
