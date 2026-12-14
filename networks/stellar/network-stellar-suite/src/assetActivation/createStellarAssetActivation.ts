import type {
    AssetActivation,
    AssetActivationParams,
    AssetActivationResult,
    AssetActivationStatus,
} from '@trezor/network-module-suite-types';
import { isStellarClassicAssetKey } from '@trezor/network-stellar/constants';

import type {
    StellarAssetActivationRequest,
    StellarAssetActivationStore,
} from './createStellarAssetActivationStore';

export type StellarAssetActivationDeps = {
    store: StellarAssetActivationStore;
};

const getStatus = ({ account, contractAddress }: AssetActivationParams): AssetActivationStatus => {
    if (account.networkType !== 'stellar' || !isStellarClassicAssetKey(contractAddress)) {
        return 'not-applicable';
    }

    return account.tokens?.some(token => token.contract === contractAddress)
        ? 'active'
        : 'inactive';
};

export const createStellarAssetActivation = (deps: StellarAssetActivationDeps): AssetActivation => {
    const start = (
        params: AssetActivationParams,
        mode: StellarAssetActivationRequest['mode'],
    ): Promise<AssetActivationResult> => {
        if (getStatus(params) === 'not-applicable') {
            return Promise.resolve('cancelled');
        }

        return deps.store.start({ ...params, mode });
    };

    return {
        getStatus,
        activate: params => start(params, 'activate'),
        deactivate: params => start(params, 'deactivate'),
    };
};
