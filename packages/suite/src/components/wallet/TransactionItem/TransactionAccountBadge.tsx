import { useContext } from 'react';

import { AccountLabel, AccountTypeBadge } from '@suite/account';
import { type Account } from '@suite-common/wallet-types';
import { Badge, Icon, Row } from '@trezor/components';
import { FolderIcon } from '@trezor/icons';

import { OwnAccountMoveContext } from './OwnAccountMoveContext';

type TransactionAccountBadgeProps = {
    account: Account;
};

export const TransactionAccountBadge = ({ account }: TransactionAccountBadgeProps) => {
    const ownAccountMove = useContext(OwnAccountMoveContext);
    // A list of accounts that span networks names those, not the network account inside one.
    const groupBadge = ownAccountMove?.renderAccountBadge?.(account.key);

    if (groupBadge !== undefined && groupBadge !== null) {
        return groupBadge;
    }

    return (
        <>
            <Badge size="small" data-testid="@transaction-item/account">
                <Row gap={4}>
                    <Icon as={FolderIcon} size={12} />
                    <AccountLabel account={account} typographyStyle="body-xs" />
                </Row>
            </Badge>
            <AccountTypeBadge
                accountType={account.accountType}
                path={account.path}
                networkType={account.networkType}
                size="small"
            />
        </>
    );
};
