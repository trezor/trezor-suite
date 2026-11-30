import { useSelector } from 'react-redux';

import { getStakingRouteNetwork, selectRouter } from '@suite/router';
import { selectDeviceStaticSessionId } from '@suite-common/device';
import { selectDeviceAccounts, selectVisibleDeviceAccounts } from '@suite-common/wallet-core';
import { createWeakMapSelector } from '@trezor/redux-utils';

import { getSelectedAccount } from '#src/utils/wallet/accountUtils';

export const selectStakingRouteAccount = createWeakMapSelector(
    [selectRouter, selectDeviceAccounts, selectVisibleDeviceAccounts, selectDeviceStaticSessionId],
    (router, accounts, visibleAccounts, deviceState) => {
        if (router.app !== 'earn-staking') return;

        if (router.hash) {
            return (
                getSelectedAccount(deviceState ?? undefined, accounts, router.params) ?? undefined
            );
        }

        if (router.route.stakingAction === undefined) {
            const networkSymbol = getStakingRouteNetwork(router.route);

            return visibleAccounts.find(account => account.symbol === networkSymbol);
        }
    },
);

export const useStakingRouteAccount = () => useSelector(selectStakingRouteAccount);
