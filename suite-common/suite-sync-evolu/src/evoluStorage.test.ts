import { type Run, createOwnerWebSocketTransport, testCreateWebSocket } from '@evolu/common';
import type { EvoluDeps } from '@evolu/common/local-first';

import {
    type SuiteSyncAccount,
    type SuiteSyncAddress,
    type SuiteSyncOutput,
    type SuiteSyncOwner,
    type SuiteSyncWallet,
    asSuiteSyncOwnerId,
    asSuiteSyncOwnerSecretHex,
} from '@suite-common/suite-sync-storage';
import { asAccountDescriptor } from '@suite-common/wallet-types';
import { asWalletDescriptor } from '@trezor/device-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { createDeferred } from '@trezor/utils';

import { createEvoluInstanceFactory } from './createEvoluInstance';
import { createEvoluStorageFactory } from './evoluStorage';
import { testCreateRunWithEvoluDeps } from '../mocks/testCreateRunWithEvoluDeps';

const btcSymbol = asNetworkSymbol('btc');

const suiteSyncOwner: SuiteSyncOwner = {
    ownerId: asSuiteSyncOwnerId('yg0UgROParTpm60ltI3hDw'),
    ownerSecret: asSuiteSyncOwnerSecretHex(
        'e17818d7c458f171885280eeef2d70078c6842b51e18ec6f2f8c9f44d3d171fd0f49a3aeff32a560d7f823321fcd24f8d8773ffa59855c6447b11af88a2fd7b5',
    ),
};

const createTestStorage = async (run: Run<EvoluDeps>) => {
    const evoluInstanceFactory = createEvoluInstanceFactory({ run });

    const storageResult = await createEvoluStorageFactory({
        evoluInstanceFactory,
        createOwnerWebSocketTransport,
    })({ suiteSyncOwner });

    if (!storageResult.success) {
        throw new Error(storageResult.error.message);
    }

    return storageResult.payload;
};

describe(createEvoluStorageFactory.name, () => {
    it('forces a new sync round using the current relay', async () => {
        const createWebSocket = testCreateWebSocket();
        const firstSync = createDeferred<void>();
        const nextSync = createDeferred<void>();
        await using run = await testCreateRunWithEvoluDeps({
            createWebSocket: (url, options) => async taskRun => {
                const result = await createWebSocket(url, options)(taskRun);
                if (!result.ok) return result;

                return {
                    ...result,
                    value: {
                        ...result.value,
                        send: data => {
                            const sent = result.value.send(data);
                            // [0] is the first sync request and [1] the one forceResync requests.
                            // Counting them is how the test waits for the two it compares below.
                            if (createWebSocket.sentMessages.length === 1) firstSync.resolve();
                            if (createWebSocket.sentMessages.length === 2) nextSync.resolve();

                            return sent;
                        },
                    },
                };
            },
        });
        const storage = await createTestStorage(run);

        await storage.updateRelayUrl('ws://relay.example.com');
        await firstSync.promise;
        await storage.forceResync();
        await nextSync.promise;

        // The resync must send a fresh sync request to the same relay.
        expect(createWebSocket.sentMessages[1]).toEqual(createWebSocket.sentMessages[0]);
        await storage.dispose();
    });

    it('stores wallet data and notifies subscribers', async () => {
        await using run = await testCreateRunWithEvoluDeps({
            createWebSocket: testCreateWebSocket({ throwOnCreate: true }),
        });
        const storage = await createTestStorage(run);
        const receivedWallets: SuiteSyncWallet[][] = [];
        const resolved = createDeferred<void>();

        const unsubscribe = storage.data.wallets.subscribe({
            onChange: data => {
                receivedWallets.push(data);
                resolved.resolve();
            },
        });

        const updateResult = storage.data.wallets.update({
            walletDescriptor: asWalletDescriptor('xpub123'),
            label: 'My Bitcoin Wallet',
        });
        expect(updateResult.success).toBe(true);

        await resolved.promise;

        expect(receivedWallets.length).toBe(1);
        expect(receivedWallets).toStrictEqual([
            [{ label: 'My Bitcoin Wallet', walletDescriptor: 'xpub123' }],
        ]);

        unsubscribe();
        await storage.dispose();
    });

    it('stores account data and notifies subscribers', async () => {
        await using run = await testCreateRunWithEvoluDeps({
            createWebSocket: testCreateWebSocket({ throwOnCreate: true }),
        });
        const storage = await createTestStorage(run);

        const receivedAccounts: SuiteSyncAccount[][] = [];
        const resolved = createDeferred<void>();

        const unsubscribe = storage.data.accounts.subscribe({
            onChange: data => {
                receivedAccounts.push(data);
                resolved.resolve();
            },
        });

        const updateResult = storage.data.accounts.update({
            accountDescriptor: asAccountDescriptor('xpub123'),
            networkSymbol: btcSymbol,
            label: 'My Bitcoin Account',
        });
        expect(updateResult.success).toBe(true);

        await resolved.promise;

        expect(receivedAccounts.length).toBe(1);
        expect(receivedAccounts).toStrictEqual([
            [
                {
                    id: 'xpub123-btc',
                    accountDescriptor: 'xpub123',
                    networkSymbol: 'btc',
                    label: 'My Bitcoin Account',
                    isHidden: null,
                },
            ],
        ]);

        unsubscribe();
        await storage.dispose();
    });

    it('keeps the account label when hiding the account and keeps it hidden when relabeling', async () => {
        await using run = await testCreateRunWithEvoluDeps({
            createWebSocket: testCreateWebSocket({ throwOnCreate: true }),
        });
        const storage = await createTestStorage(run);
        const accountDescriptor = asAccountDescriptor('xpub123');

        const receivedAccounts: SuiteSyncAccount[][] = [];
        const changes = [createDeferred<void>(), createDeferred<void>(), createDeferred<void>()];

        const unsubscribe = storage.data.accounts.subscribe({
            onChange: data => {
                changes[receivedAccounts.length]?.resolve();
                receivedAccounts.push(data);
            },
        });

        storage.data.accounts.update({
            accountDescriptor,
            networkSymbol: btcSymbol,
            label: 'Old taproot',
        });
        await changes[0]?.promise;

        storage.data.accounts.update({
            accountDescriptor,
            networkSymbol: btcSymbol,
            isHidden: true,
        });
        await changes[1]?.promise;

        storage.data.accounts.update({
            accountDescriptor,
            networkSymbol: btcSymbol,
            label: 'Empty taproot',
        });
        await changes[2]?.promise;

        expect(receivedAccounts.map(([account]) => account)).toStrictEqual([
            expect.objectContaining({ label: 'Old taproot', isHidden: null }),
            expect.objectContaining({ label: 'Old taproot', isHidden: true }),
            expect.objectContaining({ label: 'Empty taproot', isHidden: true }),
        ]);

        unsubscribe();
        await storage.dispose();
    });

    it('stores address data and notifies subscribers', async () => {
        await using run = await testCreateRunWithEvoluDeps({
            createWebSocket: testCreateWebSocket({ throwOnCreate: true }),
        });
        const storage = await createTestStorage(run);

        const receivedAddresses: SuiteSyncAddress[][] = [];
        const resolved = createDeferred<void>();

        const unsubscribe = storage.data.addresses.subscribe({
            onChange: data => {
                receivedAddresses.push(data);
                resolved.resolve();
            },
        });

        const updateResult = storage.data.addresses.update({
            address: 'bc1test123',
            label: 'My Receive Address',
            accountDescriptor: asAccountDescriptor('xpub123'),
            networkSymbol: btcSymbol,
        });
        expect(updateResult.success).toBe(true);

        await resolved.promise;

        expect(receivedAddresses.length).toBe(1);
        expect(receivedAddresses).toStrictEqual([
            [
                {
                    id: 'bc1test123-btc',
                    address: 'bc1test123',
                    label: 'My Receive Address',
                    accountDescriptor: 'xpub123',
                    networkSymbol: 'btc',
                },
            ],
        ]);

        unsubscribe();
        await storage.dispose();
    });

    it('stores output data and notifies subscribers', async () => {
        await using run = await testCreateRunWithEvoluDeps({
            createWebSocket: testCreateWebSocket({ throwOnCreate: true }),
        });
        const storage = await createTestStorage(run);

        const receivedOutputs: SuiteSyncOutput[][] = [];
        const resolved = createDeferred<void>();

        const unsubscribe = storage.data.outputs.subscribe({
            onChange: data => {
                receivedOutputs.push(data);
                resolved.resolve();
            },
        });

        const updateResult = storage.data.outputs.update({
            txId: 'abc123txid',
            txTargetId: '0',
            label: 'Payment to Alice',
            accountDescriptor: asAccountDescriptor('xpub123'),
            networkSymbol: btcSymbol,
        });
        expect(updateResult.success).toBe(true);

        await resolved.promise;

        expect(receivedOutputs.length).toBe(1);
        expect(receivedOutputs).toStrictEqual([
            [
                {
                    id: 'abc123txid-0',
                    txId: 'abc123txid',
                    txTargetId: '0',
                    label: 'Payment to Alice',
                    accountDescriptor: 'xpub123',
                    networkSymbol: 'btc',
                },
            ],
        ]);

        unsubscribe();
        await storage.dispose();
    });
});
