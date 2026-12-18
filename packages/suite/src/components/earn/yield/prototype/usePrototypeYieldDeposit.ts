import { gotoThunk } from '@suite/router';
import { type YieldDtoV2, useAllYieldOpportunities } from '@suite-common/earn-stablecoin-api';
import { getNetworkByYieldXyzId } from '@suite-common/wallet-config';
import {
    getYieldVaultContractAddress,
    selectVisibleDeviceAccounts,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { isWrappedNativeToken } from '@trezor/network-ethereum-suite-common';
import { injectDispatch } from '@trezor/redux-utils';

import { useSelector } from '#src/hooks/suite/useSelector';

import {
    type PrototypeYieldDepositStep,
    requestPrototypeYieldDepositStep,
} from './prototypeYieldDepositStep';
import { getEarnRouteParams } from '../../utils/getEarnRouteParams';

type FindDepositTargetParams = {
    accounts: Account[];
    vaults: YieldDtoV2[];
};

/**
 * PROTOTYPE: picks the first vault the connected device has a normal account for, skipping
 * wrapped-native vaults (their first step is a wrap, not the amount and approval).
 */
const findDepositTarget = ({ accounts, vaults }: FindDepositTargetParams) => {
    for (const vault of vaults) {
        const vaultAddress = getYieldVaultContractAddress(vault);
        const symbol = getNetworkByYieldXyzId(vault.network)?.symbol;

        if (!vaultAddress || !symbol || isWrappedNativeToken(symbol, vault.token.address)) {
            continue;
        }

        const account = accounts.find(
            candidate => candidate.symbol === symbol && candidate.accountType === 'normal',
        );

        if (account) {
            return { account, vaultAddress, vaultName: vault.metadata.name };
        }
    }

    return undefined;
};

export const usePrototypeYieldDeposit = () => {
    const { dispatch } = useServices(injectDispatch);
    const accounts = useSelector(selectVisibleDeviceAccounts);
    const { data: vaults, isLoading } = useAllYieldOpportunities({
        enabled: accounts.length > 0,
    });
    const target = findDepositTarget({ accounts, vaults: vaults ?? [] });

    const openDepositAtStep = (step: PrototypeYieldDepositStep) => {
        if (!target) return;

        requestPrototypeYieldDepositStep(step);
        dispatch(
            gotoThunk({
                routeName: 'earn-yield-deposit',
                params: getEarnRouteParams(target),
            }),
        );
    };

    return {
        isLoading: accounts.length > 0 && isLoading,
        vaultName: target?.vaultName,
        isAvailable: target !== undefined,
        openDepositAtStep,
    };
};
