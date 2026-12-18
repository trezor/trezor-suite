import { isTrezorDeviceWithState } from '@suite-common/device';
import type { AllLabelsForAccount } from '@suite-common/suite-sync';
import {
    createSuiteSyncAddressId,
    createSuiteSyncOutputId,
    createSuiteSyncUpdateError,
} from '@suite-common/suite-sync-storage';
import type {
    SuiteSyncAddress,
    SuiteSyncOutput,
    SuiteSyncStorage,
} from '@suite-common/suite-sync-storage';
import type { TrezorDeviceWithState } from '@suite-common/suite-types';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { asTxTargetId } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import type { StaticSessionId } from '@trezor/connect';
import { createMockDeps } from '@trezor/dependency-injection';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';
import { err, ok } from '@trezor/type-utils';

import {
    type MigrateAccountLabelsDeps,
    createMigrateAccountLabels,
} from './entities/createMigrateAccountLabels';
import {
    type MigrateAddressLabelsDeps,
    createMigrateAddressLabels,
} from './entities/createMigrateAddressLabels';
import {
    type MigrateOutputLabelsDeps,
    createMigrateOutputLabels,
} from './entities/createMigrateOutputLabels';
import {
    type MigrateWalletLabelsDeps,
    createMigrateWalletLabels,
} from './entities/createMigrateWalletLabels';
import { type GetCurrentAccountLabels, type GetLegacyAccountLabels } from './legacyLabelsMigration';
import {
    type MigrateLegacyLabelsToSuiteSyncDeps,
    createMigrateLegacyLabelsToSuiteSync,
} from './migrateLegacyLabelsToSuiteSync';

const createDevice = (staticSessionId: StaticSessionId): TrezorDeviceWithState => {
    const device = mockSuiteDevice({
        connected: true,
        available: true,
        id: 'device-id',
        state: { staticSessionId },
    });

    if (!isTrezorDeviceWithState(device)) {
        throw new Error('Expected device with static session id');
    }

    return device;
};

const createAccount = (params: {
    descriptor: string;
    symbol: NetworkSymbol;
    deviceState: StaticSessionId;
}) =>
    mockWalletAccount({
        deviceState: params.deviceState,
        descriptor: asAccountDescriptor(params.descriptor),
        symbol: params.symbol,
    });

const getLegacyAccountLabels: GetLegacyAccountLabels = () => ({
    accountLabel: undefined,
    addressLabels: {},
    outputLabels: {},
});

const createCurrentAccountLabels = (
    overrides: Partial<AllLabelsForAccount> = {},
): AllLabelsForAccount => ({
    accountLabel: null,
    addressLabels: [],
    outputLabels: [],
    ...overrides,
});

const getCurrentAccountLabels: GetCurrentAccountLabels = () => createCurrentAccountLabels();
const btcSymbol = asNetworkSymbol('btc');

const createSuiteSyncAddressLabel = (
    address: string,
    label: string,
    accountDescriptor = asAccountDescriptor('descriptor1'),
    networkSymbol: NetworkSymbol = btcSymbol,
): SuiteSyncAddress => ({
    id: createSuiteSyncAddressId(address, networkSymbol),
    address,
    label,
    accountDescriptor,
    networkSymbol,
});

const createSuiteSyncOutputLabel = (
    txId: string,
    txTargetId: string,
    label: string,
    accountDescriptor = asAccountDescriptor('descriptor1'),
    networkSymbol: NetworkSymbol = btcSymbol,
): SuiteSyncOutput => {
    const targetId = asTxTargetId(txTargetId);

    return {
        id: createSuiteSyncOutputId(txId, targetId),
        txId,
        txTargetId: targetId,
        label,
        accountDescriptor,
        networkSymbol,
    };
};

const createMigrate = (
    overrides: {
        selectedDevice?: TrezorDeviceWithState;
    } & Partial<
        MigrateLegacyLabelsToSuiteSyncDeps &
            MigrateWalletLabelsDeps &
            MigrateAccountLabelsDeps &
            MigrateAddressLabelsDeps &
            MigrateOutputLabelsDeps
    > = {},
) => {
    const { selectedDevice = createDevice('device@wallet:1'), ...depsOverrides } = overrides;
    const deps = createMockDeps({
        getAccountsByDeviceState: () => [],
        getLegacyWalletLabels: () => ({ walletLabel: 'Legacy wallet' }),
        getLegacyAccountLabels,
        getCurrentWalletLabel: () => null,
        getCurrentAccountLabels,
        writeWalletLabel: () => ok(),
        writeAccountLabel: () => ok(),
        writeAddressLabel: () => ok(),
        writeOutputLabel: () => ok(),
        ...depsOverrides,
    });

    const migrateLegacyLabelsToSuiteSync = createMigrateLegacyLabelsToSuiteSync({
        getAccountsByDeviceState: deps.getAccountsByDeviceState,
        getLegacyAccountLabels: deps.getLegacyAccountLabels,
        getCurrentAccountLabels: deps.getCurrentAccountLabels,

        migrateWalletLabels: createMigrateWalletLabels({
            getLegacyWalletLabels: deps.getLegacyWalletLabels,
            getCurrentWalletLabel: deps.getCurrentWalletLabel,
            writeWalletLabel: deps.writeWalletLabel,
        }),
        migrateAccountLabels: createMigrateAccountLabels({
            writeAccountLabel: deps.writeAccountLabel,
        }),
        migrateAddressLabels: createMigrateAddressLabels({
            writeAddressLabel: deps.writeAddressLabel,
        }),
        migrateOutputLabels: createMigrateOutputLabels({
            writeOutputLabel: deps.writeOutputLabel,
        }),
    });

    return () => migrateLegacyLabelsToSuiteSync(selectedDevice, {} as SuiteSyncStorage);
};

describe(createMigrateLegacyLabelsToSuiteSync.name, () => {
    it('migrates missing wallet, account, address, and output labels', async () => {
        const writeWalletLabel = jest.fn(() => ok());
        const writeAccountLabel = jest.fn(() => ok());
        const writeAddressLabel = jest.fn(() => ok());
        const writeOutputLabel = jest.fn(() => ok());

        const migrateLegacyLabelsToSuiteSync = createMigrate({
            getAccountsByDeviceState: () => [
                createAccount({
                    descriptor: 'descriptor1',
                    symbol: btcSymbol,
                    deviceState: 'device@wallet:1',
                }),
            ],
            getLegacyWalletLabels: () => ({ walletLabel: 'Legacy wallet' }),
            getLegacyAccountLabels: () => ({
                accountLabel: 'Legacy account',
                addressLabels: { address1: 'Legacy address' },
                outputLabels: { tx1: { '0': 'Legacy output' } },
            }),
            writeWalletLabel,
            writeAccountLabel,
            writeAddressLabel,
            writeOutputLabel,
        });

        const result = await migrateLegacyLabelsToSuiteSync();

        expect(result).toEqual(ok({ changed: 4, skipped: 0 }));

        expect(writeWalletLabel).toHaveBeenCalledTimes(1);
        expect(writeAccountLabel).toHaveBeenCalledTimes(1);
        expect(writeAddressLabel).toHaveBeenCalledTimes(1);
        expect(writeOutputLabel).toHaveBeenCalledTimes(1);
    });

    it('skips labels already present in SuiteSync', async () => {
        const migrateLegacyLabelsToSuiteSync = createMigrate({
            getAccountsByDeviceState: () => [
                createAccount({
                    descriptor: 'descriptor1',
                    symbol: btcSymbol,
                    deviceState: 'device@wallet:1',
                }),
            ],
            getLegacyWalletLabels: () => ({ walletLabel: 'Legacy wallet' }),
            getLegacyAccountLabels: () => ({
                accountLabel: 'Legacy account',
                addressLabels: { address1: 'Legacy address' },
                outputLabels: { tx1: { '0': 'Legacy output' } },
            }),
            getCurrentWalletLabel: () => 'SuiteSync wallet',
            getCurrentAccountLabels: () =>
                createCurrentAccountLabels({
                    accountLabel: 'SuiteSync account',
                    addressLabels: [createSuiteSyncAddressLabel('address1', 'SuiteSync address')],
                    outputLabels: [createSuiteSyncOutputLabel('tx1', '0', 'SuiteSync output')],
                }),
        });

        const result = await migrateLegacyLabelsToSuiteSync();

        expect(result).toEqual(ok({ changed: 0, skipped: 4 }));
    });

    it('migrates only the selected device', async () => {
        const getAccountsByDeviceState = jest.fn(() => []);

        const migrateLegacyLabelsToSuiteSync = createMigrate({
            selectedDevice: createDevice('device@wallet:2'),
            getAccountsByDeviceState,
        });

        await migrateLegacyLabelsToSuiteSync();

        expect(getAccountsByDeviceState).toHaveBeenCalledWith('device@wallet:2');
    });

    it('is idempotent across repeated runs', async () => {
        let hasWalletLabel = false;

        const writeWalletLabel = jest.fn(() => {
            hasWalletLabel = true;

            return ok();
        });

        const migrateLegacyLabelsToSuiteSync = createMigrate({
            getCurrentWalletLabel: () => (hasWalletLabel ? 'Legacy wallet' : null),
            writeWalletLabel,
        });

        const firstRun = await migrateLegacyLabelsToSuiteSync();
        const secondRun = await migrateLegacyLabelsToSuiteSync();

        expect(firstRun).toEqual(ok({ changed: 1, skipped: 0 }));
        expect(secondRun).toEqual(ok({ changed: 0, skipped: 1 }));

        expect(writeWalletLabel).toHaveBeenCalledTimes(1);
    });

    it('returns typed failure when a SuiteSync update fails', async () => {
        const migrateLegacyLabelsToSuiteSync = createMigrate({
            writeWalletLabel: () => err(createSuiteSyncUpdateError({ reason: 'boom' })),
        });

        await expect(migrateLegacyLabelsToSuiteSync()).resolves.toEqual({
            success: false,
            error: {
                type: 'update-failed',
                entity: 'wallet',
                deviceStaticSessionId: 'device@wallet:1',
                cause: createSuiteSyncUpdateError({ reason: 'boom' }),
            },
        });
    });
});
