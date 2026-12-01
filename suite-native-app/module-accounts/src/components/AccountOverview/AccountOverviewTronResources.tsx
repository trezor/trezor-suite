import { useSelector } from 'react-redux';

import { type AccountsRootState, selectAccountByKey } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { TronResources } from '@suite-native/accounts';

import { type AccountOverviewFlow } from './types';

type AccountOverviewTronResourcesProps = {
    accountKey: AccountKey;
    flowType: AccountOverviewFlow;
};

export const AccountOverviewTronResources = ({
    accountKey,
    flowType,
}: AccountOverviewTronResourcesProps) => {
    const account = useSelector((state: AccountsRootState) =>
        selectAccountByKey(state, accountKey),
    );
    // An unused account has no resources to show.
    if (account?.networkType !== 'tron' || account.empty || flowType !== 'overview') {
        return null;
    }

    return <TronResources accountKey={accountKey} />;
};
