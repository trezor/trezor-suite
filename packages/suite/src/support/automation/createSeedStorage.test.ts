import { deviceInitialState } from '@suite-common/device';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { transactionsActions } from '@suite-common/wallet-core';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { createMockDeps } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';

import * as STORAGE from '#src/actions/suite/constants/storageConstants';
import { createEmptyStoragePayload } from '#src/storage/createEmptyStoragePayload';

import { type SeedStorageDeps, createSeedStorage } from './createSeedStorage';

describe(createSeedStorage.name, () => {
    const device = mockSuiteDevice();
    const account = mockWalletAccount({ symbol: asNetworkSymbol('btc') });

    const createDeps = () =>
        createMockDeps<SeedStorageDeps>({
            dispatch: () => undefined,
            getState: () => ({
                wallet: { accounts: [account] },
                device: { ...deviceInitialState, devices: [device], selectedDevice: device },
            }),
            selectDevice: () => Promise.resolve(undefined),
        });

    it('dispatches what startup does, with the given slices over the empty defaults', async () => {
        const deps = createDeps();
        const stored = { accounts: [account], devices: [device] };
        const seededPhishing = [{ key: account.key, value: ['txid'] }];
        const storage = { ...stored, phishing: seededPhishing };

        const { txs, phishing: _, ...storageDefaults } = createEmptyStoragePayload();

        const result = await createSeedStorage(deps)({ storage });

        expect(jest.mocked(deps.dispatch).mock.calls).toEqual([
            [{ type: STORAGE.LOAD, payload: { ...storageDefaults, ...stored } }],
            [transactionsActions.restoreTransactions({ txs, phishing: seededPhishing })],
        ]);
        expect(deps.selectDevice).not.toHaveBeenCalled();
        expect(result).toEqual({
            accounts: 1,
            devices: 1,
            selectedDevice: true,
            filledKeys: Object.keys(createEmptyStoragePayload()).filter(
                key => !Object.hasOwn(storage, key),
            ),
            unknownKeys: [],
        });
    });

    it('reports keys no store reads and selects the device it was given', async () => {
        const deps = createDeps();

        const result = await createSeedStorage(deps)({
            storage: { accounts: [], devicess: [device] },
            selectedDevice: { ...device },
        });

        expect(result.unknownKeys).toEqual(['devicess']);
        expect(result.filledKeys).toContain('devices');
        expect(deps.selectDevice).toHaveBeenCalledWith(device);
    });
});
