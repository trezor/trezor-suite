import { type UpdateOutputLabelParams } from '@suite-common/suite-sync-types';
import { asTxTargetId } from '@suite-common/wallet-types';
import type { StaticSessionId } from '@trezor/connect';
import { createMockDeps, mock } from '@trezor/dependency-injection';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { err, ok } from '@trezor/type-utils';

import { type UpdateOutputLabelDeps, createUpdateOutputLabel } from './createUpdateOutputLabel';
import { createSuiteSyncStorageMock } from '../../../../mocks/mockCreateSuiteSyncStorage';
import { SuiteSyncUnavailableOnDeviceError } from '../../../createEnsureSuiteSyncKeys';

const deviceStaticSessionId: StaticSessionId = '1@2:3';
const networkSymbol = asNetworkSymbol('btc');
const accountDescriptor = asAccountDescriptor('accountDescriptor');

const params: UpdateOutputLabelParams = {
    deviceStaticSessionId,
    txId: 'txid',
    txTargetId: asTxTargetId('1'),
    label: 'New Output Label',
    accountDescriptor,
    networkSymbol,
};

describe(createUpdateOutputLabel.name, () => {
    it('ensures storage then writes the label with it', async () => {
        const storage = createSuiteSyncStorageMock();
        const writeResult = ok();

        const deps = createMockDeps<UpdateOutputLabelDeps>({
            ensureWalletSuiteSyncOn: () => Promise.resolve(ok(storage)),
            writeOutputLabel: mock(() => writeResult),
        });

        const result = await createUpdateOutputLabel(deps)(params);

        expect(deps.ensureWalletSuiteSyncOn).toHaveBeenCalledWith({
            deviceStaticSessionId,
            isWriteMode: true,
        });
        expect(deps.writeOutputLabel).toHaveBeenCalledWith({ storage, data: params });
        expect(result).toBe(writeResult);
    });

    it('returns ensureWalletSuiteSyncOn error without writing', async () => {
        const ensureWalletSuiteSyncOnResult = err(SuiteSyncUnavailableOnDeviceError());

        const deps = createMockDeps<UpdateOutputLabelDeps>({
            ensureWalletSuiteSyncOn: () => Promise.resolve(ensureWalletSuiteSyncOnResult),
            writeOutputLabel: mock(() => ok()),
        });

        const result = await createUpdateOutputLabel(deps)(params);

        expect(result).toBe(ensureWalletSuiteSyncOnResult);
        expect(deps.writeOutputLabel).not.toHaveBeenCalled();
    });
});
