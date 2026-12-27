import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { type AccountsRootState, selectAccounts } from '@suite-common/wallet-core';
import { Column, Row, Text } from '@trezor/components';

import { MigrationNetworkAccountBadge } from './MigrationNetworkAccountBadge';
import { MultichainAccountTile } from '../common/MultichainAccountTile';
import {
    type MultichainAccountsRootState,
    selectMultichainAccountById,
} from '../multichainAccounts/multichainAccountSelectors';
import { type MultichainAccountId } from '../multichainAccounts/multichainAccountTypes';

type MigrationAccountRowProps = {
    multichainAccountId: MultichainAccountId;
};

/** A multi-chain account with the network accounts it is made of, under the names they had. */
export const MigrationAccountRow = ({ multichainAccountId }: MigrationAccountRowProps) => {
    const multichainAccount = useSelector((state: MultichainAccountsRootState) =>
        selectMultichainAccountById(state, multichainAccountId),
    );
    const networkAccounts = useSelector((state: AccountsRootState) => selectAccounts(state));

    if (multichainAccount === undefined) {
        return null;
    }

    const members = networkAccounts.filter(({ key }) =>
        multichainAccount.allAccountKeys.includes(key),
    );

    return (
        <Row gap={12} alignItems="flex-start" data-testid="@north-star/migration/account">
            <MultichainAccountTile
                icon={multichainAccount.icon}
                colour={multichainAccount.colour}
            />
            <Column gap={6} alignItems="flex-start" flex="1" minWidth={0}>
                <Text typographyStyle="body-md-strong">{multichainAccount.name}</Text>
                {members.length === 0 ? (
                    <Text typographyStyle="body-sm" color="contentSecondary">
                        <Translation id="TR_NS_MIGRATION_EMPTY_ACCOUNT" />
                    </Text>
                ) : (
                    <Row gap={6} flexWrap="wrap">
                        {members.map(account => (
                            <MigrationNetworkAccountBadge key={account.key} account={account} />
                        ))}
                    </Row>
                )}
            </Column>
        </Row>
    );
};
