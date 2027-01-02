import {
    type SuiteSyncAddress,
    type SuiteSyncOutput,
    createSuiteSyncAddressId,
    createSuiteSyncOutputId,
} from '@suite-common/suite-sync-storage';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';
import { err, ok } from '@trezor/type-utils';

import { type Bip329ToSuiteSyncDeps, createBip329ToSuiteSync } from './createBip329ToSuiteSync';
import { type SuiteSyncToBip329Deps, createSuiteSyncToBip329 } from './createSuiteSyncToBip329';

const account = mockWalletAccount({
    symbol: asNetworkSymbol('btc'),
    deviceState: '1@2:3',
});

const createDeps = () => ({
    updateOutputLabel: jest.fn().mockImplementation(() => Promise.resolve(ok())),
    updateAddressLabel: jest.fn().mockImplementation(() => Promise.resolve(ok())),
});

const createInMemoryLabels = () => {
    let addresses: SuiteSyncAddress[] = [];
    let outputs: SuiteSyncOutput[] = [];

    const deps: Bip329ToSuiteSyncDeps & SuiteSyncToBip329Deps = {
        updateAddressLabel: ({ address, label, accountDescriptor, networkSymbol }) => {
            const id = createSuiteSyncAddressId(address, networkSymbol);
            addresses.push({ id, address, label, accountDescriptor, networkSymbol });

            return Promise.resolve(ok());
        },
        updateOutputLabel: ({ txId, txTargetId, label, accountDescriptor, networkSymbol }) => {
            const id = createSuiteSyncOutputId(txId, txTargetId);
            outputs.push({ id, txId, txTargetId, label, accountDescriptor, networkSymbol });

            return Promise.resolve(ok());
        },
        getAllLabelsForAccount: ({ accountDescriptor, networkSymbol }) => {
            const isOfAccount = (item: SuiteSyncAddress | SuiteSyncOutput) =>
                item.accountDescriptor === accountDescriptor &&
                item.networkSymbol === networkSymbol;

            return {
                accountLabel: null,
                addressLabels: addresses.filter(isOfAccount),
                outputLabels: outputs.filter(isOfAccount),
            };
        },
    };

    const clear = () => {
        addresses = [];
        outputs = [];
    };

    return { deps, clear };
};

describe(createBip329ToSuiteSync.name, () => {
    it('syncs supported bip329 labels', async () => {
        const deps = createDeps();
        const importBip329ToSuiteSync = createBip329ToSuiteSync(deps);

        const result = await importBip329ToSuiteSync({
            deviceStaticSessionId: account.deviceState,
            accountDescriptor: account.descriptor,
            networkSymbol: account.symbol,
            bip329Labels: [
                {
                    type: 'output',
                    ref: 'txid:1',
                    label: 'Output label',
                },
                {
                    type: 'addr',
                    ref: 'bc1qaddress',
                    label: 'Address label',
                },
            ],
        });

        expect(deps.updateOutputLabel).toHaveBeenCalledWith({
            txId: 'txid',
            txTargetId: '1',
            label: 'Output label',
            networkSymbol: 'btc',
            deviceStaticSessionId: account.deviceState,
            accountDescriptor: account.descriptor,
        });
        expect(deps.updateAddressLabel).toHaveBeenCalledWith({
            address: 'bc1qaddress',
            label: 'Address label',
            networkSymbol: 'btc',
            deviceStaticSessionId: account.deviceState,
            accountDescriptor: account.descriptor,
        });
        expect(result).toEqual(ok());
    });

    it.each<NetworkSymbol>([asNetworkSymbol('btc'), asNetworkSymbol('ltc')])(
        'exports the same labels again after importing them into a %s account',
        async symbol => {
            const { deps, clear } = createInMemoryLabels();
            const exportSuiteSyncToBip329 = createSuiteSyncToBip329(deps);
            const importBip329ToSuiteSync = createBip329ToSuiteSync(deps);
            const exportedAccount = mockWalletAccount({
                symbol,
                deviceState: 'walletDescriptor@deviceId:1',
            });
            const labelParams = {
                accountDescriptor: exportedAccount.descriptor,
                networkSymbol: symbol,
                deviceStaticSessionId: exportedAccount.deviceState,
            };

            await deps.updateOutputLabel({
                ...labelParams,
                txId: 'txid',
                txTargetId: '1',
                label: 'Output label',
            });
            await deps.updateAddressLabel({
                ...labelParams,
                address: 'address',
                label: 'Address label',
            });
            const { labelsToExport } = exportSuiteSyncToBip329({ account: exportedAccount });
            clear();

            await importBip329ToSuiteSync({ ...labelParams, bip329Labels: labelsToExport });

            expect(labelsToExport).toHaveLength(2);
            expect(exportSuiteSyncToBip329({ account: exportedAccount }).labelsToExport).toEqual(
                labelsToExport,
            );
        },
    );

    it('ignores unsupported bip329 label types', async () => {
        const deps = createDeps();
        const importBip329ToSuiteSync = createBip329ToSuiteSync(deps);

        const result = await importBip329ToSuiteSync({
            deviceStaticSessionId: account.deviceState,
            accountDescriptor: account.descriptor,
            networkSymbol: account.symbol,
            bip329Labels: [
                { type: 'tx', ref: 'txid', label: 'Transaction label' },
                { type: 'wallet', ref: 'walletRef', label: 'Wallet label' },
                { type: 'xpub', ref: 'xpubRef', label: 'Xpub label' },
                { type: 'pubkey', ref: 'pubkeyRef', label: 'Pubkey label' },
                { type: 'input', ref: 'inputRef', label: 'Input label' },
            ],
        });

        expect(deps.updateOutputLabel).not.toHaveBeenCalled();
        expect(deps.updateAddressLabel).not.toHaveBeenCalled();
        expect(result).toEqual(ok());
    });

    it('returns the first label update error', async () => {
        const updateError = err({
            type: 'SuiteSyncUnavailableOnDeviceError',
        });
        const deps = createDeps();
        deps.updateOutputLabel.mockResolvedValue(updateError);

        const importBip329ToSuiteSync = createBip329ToSuiteSync(deps);
        const result = await importBip329ToSuiteSync({
            deviceStaticSessionId: account.deviceState,
            accountDescriptor: account.descriptor,
            networkSymbol: account.symbol,
            bip329Labels: [
                {
                    type: 'output',
                    ref: 'txid:1',
                    label: 'Output label',
                },
                {
                    type: 'addr',
                    ref: 'bc1qaddress',
                    label: 'Address label',
                },
            ],
        });

        expect(deps.updateOutputLabel).toHaveBeenCalledTimes(1);
        expect(deps.updateAddressLabel).not.toHaveBeenCalled();
        expect(result).toBe(updateError);
    });
});
