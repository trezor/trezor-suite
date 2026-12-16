import { useSelector } from 'react-redux';

import { type TokenAddress } from '@suite-common/tokens';
import { selectAccountByKey } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { type NativeAccountsRootState, type OnSelectAccount } from '@suite-native/accounts';

import { AssetAccountListItem } from '../AssetAccountListItem';

type AssetAccountsListRowProps = {
    accountKey: AccountKey;
    contractAddress?: TokenAddress;
    isSendFlow: boolean;
    onSelectAccount: OnSelectAccount;
};

export const AssetAccountsListRow = ({
    accountKey,
    contractAddress,
    isSendFlow,
    onSelectAccount,
}: AssetAccountsListRowProps) => {
    const account = useSelector((state: NativeAccountsRootState) =>
        selectAccountByKey(state, accountKey),
    );

    if (!account) {
        return null;
    }

    return (
        <AssetAccountListItem
            account={account}
            contractAddress={contractAddress}
            shouldExcludeStaking={isSendFlow}
            onPress={onSelectAccount}
        />
    );
};
