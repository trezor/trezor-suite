import type {
    AssetActivationParams,
    AssetActivationResult,
} from '@trezor/network-module-suite-types';
import { type Deferred, createDeferred } from '@trezor/utils';

export type StellarAssetActivationRequest =
    | (AssetActivationParams & { mode: 'activate' | 'deactivate' })
    | (Pick<AssetActivationParams, 'account'> & { mode: 'input' });

export type StellarAssetActivationStore = {
    subscribe: (listener: () => void) => () => void;
    getRequest: () => StellarAssetActivationRequest | null;
    start: (request: StellarAssetActivationRequest) => Promise<AssetActivationResult>;
    update: (request: StellarAssetActivationRequest) => void;
    finish: (result: AssetActivationResult) => void;
};

type PendingRequest = {
    request: StellarAssetActivationRequest;
    deferred: Deferred<AssetActivationResult>;
};

export const createStellarAssetActivationStore = (): StellarAssetActivationStore => {
    const listeners = new Set<() => void>();
    let pending: PendingRequest | null = null;

    const notify = () => listeners.forEach(listener => listener());

    const finish = (result: AssetActivationResult) => {
        if (!pending) {
            return;
        }

        const { deferred } = pending;
        pending = null;
        notify();
        deferred.resolve(result);
    };

    return {
        subscribe: listener => {
            listeners.add(listener);

            return () => {
                listeners.delete(listener);
                if (listeners.size === 0) {
                    finish('cancelled');
                }
            };
        },
        getRequest: () => pending?.request ?? null,
        start: request => {
            if (pending || listeners.size === 0) {
                return Promise.resolve('cancelled');
            }

            pending = { request, deferred: createDeferred<AssetActivationResult>() };
            notify();

            return pending.deferred.promise;
        },
        update: request => {
            if (!pending) {
                return;
            }

            pending = { ...pending, request };
            notify();
        },
        finish,
    };
};
