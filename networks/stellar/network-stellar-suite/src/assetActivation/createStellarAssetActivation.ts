import {
    type StellarContractTokensRootState,
    addStellarContractTokenThunk,
    removeStellarContractTokenThunk,
    selectIsStellarContractTokenWatched,
} from '@suite-common/wallet-core';
import type {
    AssetActivation,
    AssetActivationParams,
    AssetActivationResult,
    AssetActivationStatus,
} from '@trezor/network-module-suite-types';
import { isStellarClassicAssetKey } from '@trezor/network-stellar/constants';
import type { DispatchDep } from '@trezor/redux-utils';

import type { StellarAssetActivationStore } from './createStellarAssetActivationStore';

export type StellarAssetActivationDeps = DispatchDep & {
    store: StellarAssetActivationStore;
    getState: () => StellarContractTokensRootState;
};

export const createStellarAssetActivation = (deps: StellarAssetActivationDeps): AssetActivation => {
    const getStatus = ({
        account,
        contractAddress,
    }: AssetActivationParams): AssetActivationStatus => {
        if (account.networkType !== 'stellar') {
            return 'not-applicable';
        }

        const isHeld = account.tokens?.some(token => token.contract === contractAddress) ?? false;

        if (isStellarClassicAssetKey(contractAddress)) {
            return isHeld ? 'active' : 'inactive';
        }

        if (selectIsStellarContractTokenWatched(deps.getState(), account.key, contractAddress)) {
            return 'active';
        }

        return isHeld ? 'not-applicable' : 'inactive';
    };

    const start = (
        params: AssetActivationParams,
        mode: 'activate' | 'deactivate',
    ): Promise<AssetActivationResult> => {
        if (getStatus(params) === 'not-applicable') {
            return Promise.resolve('cancelled');
        }

        if (!isStellarClassicAssetKey(params.contractAddress)) {
            const thunk =
                mode === 'activate'
                    ? addStellarContractTokenThunk
                    : removeStellarContractTokenThunk;
            deps.dispatch(
                thunk({ accountKey: params.account.key, contract: params.contractAddress }),
            );

            return Promise.resolve('completed');
        }

        return deps.store.start({ ...params, mode });
    };

    return {
        getStatus,
        activate: params => start(params, 'activate'),
        deactivate: params => start(params, 'deactivate'),
        activateManually: ({ account }) => {
            if (account.networkType !== 'stellar') {
                return Promise.resolve('cancelled');
            }

            return deps.store.start({ account, mode: 'input' });
        },
    };
};
