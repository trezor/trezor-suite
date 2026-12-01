import { useSelector } from 'react-redux';

import { ExperimentId, useIsExperimentVariantActive } from '@suite-common/message-system';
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
    const isAssetFirstVariant = useIsExperimentVariantActive({
        experimentId: ExperimentId.assetFirstHomeTableMobile,
        variant: 'B',
    });

    // The original variant shows the resources on the account detail, a tap away. An unused
    // account has no resources to show.
    if (
        account?.networkType !== 'tron' ||
        account.empty ||
        flowType !== 'overview' ||
        !isAssetFirstVariant
    ) {
        return null;
    }

    return <TronResources accountKey={accountKey} />;
};
