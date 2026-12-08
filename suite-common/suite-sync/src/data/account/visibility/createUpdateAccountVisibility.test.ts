import { asAccountDescriptor, createAccountKey } from '@suite-common/wallet-types';
import { type StaticSessionId } from '@trezor/connect';
import { createMockDeps, mock } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { err, ok } from '@trezor/type-utils';

import {
    type UpdateAccountVisibilityDeps,
    createUpdateAccountVisibility,
} from './createUpdateAccountVisibility';
import { createSuiteSyncStorageMock } from '../../../../mocks/mockCreateSuiteSyncStorage';
import { SuiteSyncUnavailableOnDeviceError } from '../../../createEnsureSuiteSyncKeys';

const deviceStaticSessionId: StaticSessionId = '1@2:3';
const accountKey = createAccountKey({
    accountDescriptor: asAccountDescriptor('accountDescriptor'),
    networkSymbol: asNetworkSymbol('btc'),
    deviceStaticSessionId,
});

describe(createUpdateAccountVisibility.name, () => {
    it('ensures the storage in write mode, then writes the visibility with it', async () => {
        const storage = createSuiteSyncStorageMock();
        const writeResult = ok();

        const deps = createMockDeps<UpdateAccountVisibilityDeps>({
            ensureWalletSuiteSyncOn: () => Promise.resolve(ok(storage)),
            writeAccountVisibility: mock(() => writeResult),
        });

        const result = await createUpdateAccountVisibility(deps)({
            deviceStaticSessionId,
            accountKey,
            isHidden: true,
        });

        expect(deps.ensureWalletSuiteSyncOn).toHaveBeenCalledWith({
            deviceStaticSessionId,
            isWriteMode: true,
        });
        expect(deps.writeAccountVisibility).toHaveBeenCalledWith({
            storage,
            data: { deviceStaticSessionId, accountKey, isHidden: true },
        });
        expect(result).toBe(writeResult);
    });

    it('returns the ensureWalletSuiteSyncOn error without writing', async () => {
        const ensureWalletSuiteSyncOnResult = err(SuiteSyncUnavailableOnDeviceError());

        const deps = createMockDeps<UpdateAccountVisibilityDeps>({
            ensureWalletSuiteSyncOn: () => Promise.resolve(ensureWalletSuiteSyncOnResult),
            writeAccountVisibility: mock(() => ok()),
        });

        const result = await createUpdateAccountVisibility(deps)({
            deviceStaticSessionId,
            accountKey,
            isHidden: false,
        });

        expect(result).toBe(ensureWalletSuiteSyncOnResult);
        expect(deps.writeAccountVisibility).not.toHaveBeenCalled();
    });
});
