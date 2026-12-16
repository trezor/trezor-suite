import { useSelector } from 'react-redux';

import { selectAccountByKey } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';

import { AccountsListItem } from './AccountsListItem';
import { type NativeAccountsRootState } from '../../selectors';
import { type OnSelectAccount } from '../../types';

type AccountsListRowProps = {
    accountKey: AccountKey;
    onSelectAccount: OnSelectAccount;
};

export const AccountsListRow = ({ accountKey, onSelectAccount }: AccountsListRowProps) => {
    const account = useSelector((state: NativeAccountsRootState) =>
        selectAccountByKey(state, accountKey),
    );

    if (!account) {
        return null;
    }

    return <AccountsListItem account={account} onPress={onSelectAccount} />;
};
