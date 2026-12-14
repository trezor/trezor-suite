import { type FunctionComponent, useSyncExternalStore } from 'react';

import type { AssetActivation } from '@trezor/network-module-suite-types';

import { StellarManageTokenModal } from './StellarManageTokenModal';
import { type StellarTokenInput, StellarTokenInputModal } from './StellarTokenInputModal';
import type { StellarAssetActivationStore } from './createStellarAssetActivationStore';

export type StellarAssetActivationHostDeps = {
    store: StellarAssetActivationStore;
    assetActivation: AssetActivation;
};

export type StellarAssetActivationHost = FunctionComponent;

export const createStellarAssetActivationHost =
    (deps: StellarAssetActivationHostDeps): StellarAssetActivationHost =>
    () => {
        const request = useSyncExternalStore(deps.store.subscribe, deps.store.getRequest);

        if (!request) {
            return null;
        }

        const finishCancelled = () => deps.store.finish('cancelled');

        if (request.mode === 'input') {
            const submitToken = async (token: StellarTokenInput) => {
                if (token.standard === 'STELLAR-CLASSIC') {
                    deps.store.update({
                        mode: 'activate',
                        account: request.account,
                        contractAddress: `${token.assetCode}-${token.assetIssuer}`,
                    });

                    return;
                }

                const result = await deps.assetActivation.activate({
                    account: request.account,
                    contractAddress: token.contract,
                });
                deps.store.finish(result);
            };

            return <StellarTokenInputModal onSubmit={submitToken} onCancel={finishCancelled} />;
        }

        return (
            <StellarManageTokenModal
                mode={request.mode}
                account={request.account}
                contractAddress={request.contractAddress}
                onSuccess={() => deps.store.finish('completed')}
                onCancel={finishCancelled}
            />
        );
    };
