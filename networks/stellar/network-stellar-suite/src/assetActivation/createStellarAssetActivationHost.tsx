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

        const { mode, account, contractAddress } = request;
        const onSuccess = () => deps.store.finish('completed');
        const onCancel = () => deps.store.finish('cancelled');

        if (mode === 'activate') {
            return (
                <StellarManageTokenModal
                    mode="activate"
                    account={account}
                    symbol={account.symbol}
                    contractAddress={contractAddress}
                    onSuccess={onSuccess}
                    onCancel={onCancel}
                />
            );
        }

        const tokenBalance =
            account.tokens?.find(token => token.contract === contractAddress)?.balance ?? '0';

        return (
            <StellarManageTokenModal
                mode="deactivate"
                account={account}
                symbol={account.symbol}
                contractAddress={contractAddress}
                tokenBalance={tokenBalance}
                onSuccess={onSuccess}
                onCancel={onCancel}
            />
        );
    };
