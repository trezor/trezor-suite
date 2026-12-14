import { type FunctionComponent, useSyncExternalStore } from 'react';

import { StellarManageTokenModal } from './StellarManageTokenModal';
import type { StellarAssetActivationStore } from './createStellarAssetActivationStore';

export type StellarAssetActivationHostDeps = {
    store: StellarAssetActivationStore;
};

export type StellarAssetActivationHost = FunctionComponent;

export const createStellarAssetActivationHost =
    (deps: StellarAssetActivationHostDeps): StellarAssetActivationHost =>
    () => {
        const request = useSyncExternalStore(deps.store.subscribe, deps.store.getRequest);

        if (!request) {
            return null;
        }

        return (
            <StellarManageTokenModal
                mode={request.mode}
                account={request.account}
                contractAddress={request.contractAddress}
                onSuccess={() => deps.store.finish('completed')}
                onCancel={() => deps.store.finish('cancelled')}
            />
        );
    };
