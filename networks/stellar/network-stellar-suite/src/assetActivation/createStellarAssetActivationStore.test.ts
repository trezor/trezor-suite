import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { createStellarAssetActivationStore } from './createStellarAssetActivationStore';
import type { StellarAssetActivationRequest } from './createStellarAssetActivationStore';

const request: StellarAssetActivationRequest = {
    mode: 'activate',
    account: mockWalletAccount({ symbol: asNetworkSymbol('xlm') }),
    contractAddress: 'USDC-GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN',
};

const setup = () => {
    const store = createStellarAssetActivationStore();
    const listener = jest.fn();
    const unsubscribe = store.subscribe(listener);

    return { store, listener, unsubscribe };
};

describe('createStellarAssetActivationStore', () => {
    it('exposes the request and notifies subscribers when started', () => {
        const { store, listener } = setup();

        store.start(request);

        expect(store.getRequest()).toBe(request);
        expect(listener).toHaveBeenCalledTimes(1);
    });

    it.each(['completed', 'cancelled'] as const)(
        'resolves the pending request with %s and clears it',
        async result => {
            const { store } = setup();
            const pending = store.start(request);

            store.finish(result);

            await expect(pending).resolves.toBe(result);
            expect(store.getRequest()).toBeNull();
        },
    );

    it('keeps the first result when the modal reports success and then closes', async () => {
        const { store, listener } = setup();
        const pending = store.start(request);

        store.finish('completed');
        store.finish('cancelled');

        await expect(pending).resolves.toBe('completed');
        expect(listener).toHaveBeenCalledTimes(2);
    });

    it('cancels a second request while one is pending and keeps the first one', async () => {
        const { store } = setup();
        const first = store.start(request);

        await expect(store.start({ ...request, mode: 'deactivate' })).resolves.toBe('cancelled');
        expect(store.getRequest()).toBe(request);

        store.finish('completed');
        await expect(first).resolves.toBe('completed');
    });

    it('replaces the pending request and resolves the original caller', async () => {
        const { store, listener } = setup();
        const pending = store.start({ account: request.account, mode: 'input' });

        store.update(request);

        expect(store.getRequest()).toBe(request);
        expect(listener).toHaveBeenCalledTimes(2);
        store.finish('completed');
        await expect(pending).resolves.toBe('completed');
    });

    it('ignores an update without a pending request', () => {
        const { store, listener } = setup();

        store.update(request);

        expect(store.getRequest()).toBeNull();
        expect(listener).not.toHaveBeenCalled();
    });

    it('cancels the request without opening it when no host is subscribed', async () => {
        const store = createStellarAssetActivationStore();

        await expect(store.start(request)).resolves.toBe('cancelled');
        expect(store.getRequest()).toBeNull();
    });

    it('cancels the pending request when the last host unsubscribes', async () => {
        const { store, unsubscribe } = setup();
        const pending = store.start(request);

        unsubscribe();

        await expect(pending).resolves.toBe('cancelled');
        expect(store.getRequest()).toBeNull();
    });

    it('keeps the pending request while another host stays subscribed', () => {
        const { store, unsubscribe } = setup();
        store.subscribe(jest.fn());
        store.start(request);

        unsubscribe();

        expect(store.getRequest()).toBe(request);
    });

    it('opens a new request after the host subscribes again', async () => {
        const { store, unsubscribe } = setup();
        unsubscribe();
        store.subscribe(jest.fn());

        const pending = store.start(request);
        store.finish('completed');

        await expect(pending).resolves.toBe('completed');
    });
});
