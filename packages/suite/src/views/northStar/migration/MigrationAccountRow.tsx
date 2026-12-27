import { useSelector } from 'react-redux';

import styled from 'styled-components';

import { Translation, useTranslation } from '@suite/intl';
import { type AccountsRootState, selectAccounts } from '@suite-common/wallet-core';
import { Column, Text } from '@trezor/components';

import { MigrationNetworkAccountBadge } from './MigrationNetworkAccountBadge';
import { MultichainAccountTile } from '../common/MultichainAccountTile';
import {
    type MultichainAccountsRootState,
    selectMultichainAccountById,
} from '../multichainAccounts/multichainAccountSelectors';
import { type MultichainAccountId } from '../multichainAccounts/multichainAccountTypes';

const ListItem = styled.div`
    display: flex;
    align-items: flex-start;
    gap: 12px;
`;

const Members = styled.div`
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
`;

type MigrationAccountRowProps = {
    multichainAccountId: MultichainAccountId;
};

/** A multi-chain account with the network accounts it is made of, under the names they had. */
export const MigrationAccountRow = ({ multichainAccountId }: MigrationAccountRowProps) => {
    const multichainAccount = useSelector((state: MultichainAccountsRootState) =>
        selectMultichainAccountById(state, multichainAccountId),
    );
    const networkAccounts = useSelector((state: AccountsRootState) => selectAccounts(state));
    const { translationString } = useTranslation();

    if (multichainAccount === undefined) {
        return null;
    }

    const members = networkAccounts.filter(({ key }) =>
        multichainAccount.allAccountKeys.includes(key),
    );

    return (
        <ListItem role="listitem" data-testid="@north-star/migration/account">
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
                    <Members
                        role="group"
                        aria-label={translationString('TR_NS_MIGRATION_MADE_OF', {
                            account: multichainAccount.name,
                        })}
                    >
                        {members.map(account => (
                            <MigrationNetworkAccountBadge key={account.key} account={account} />
                        ))}
                    </Members>
                )}
            </Column>
        </ListItem>
    );
};
