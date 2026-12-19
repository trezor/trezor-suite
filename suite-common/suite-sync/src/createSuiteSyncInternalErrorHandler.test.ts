import {
    type AllocateOwnerQuota,
    type AllocateOwnerQuotaErr,
    type AllocateOwnerQuotaOutcome,
} from '@suite-common/suite-sync-quota-manager';
import { type SuiteSyncStorage, asSuiteSyncOwnerId } from '@suite-common/suite-sync-storage';
import { mockSuiteSyncStorage } from '@suite-common/suite-sync-storage/mocks';
import { asDelegatedIdentityKey } from '@suite-common/suite-types';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { type StaticSessionId } from '@trezor/connect';
import { createMockDeps, mock } from '@trezor/dependency-injection';
import { DeviceError, type DeviceErrorType } from '@trezor/device';
import { asWalletDescriptor } from '@trezor/device-utils';
import { type NullablePropsRecursive, type Result, err, ok } from '@trezor/type-utils';
import { createDeferred } from '@trezor/utils';

import {
    type SuiteSyncInternalErrorHandlerDeps,
    createSuiteSyncInternalErrorHandler,
} from './createSuiteSyncInternalErrorHandler';

const ownerId = asSuiteSyncOwnerId('owner-id');
const otherOwnerId = asSuiteSyncOwnerId('other-owner-id');
const delegatedKey = asDelegatedIdentityKey('delegated-key');
const walletDescriptor = asWalletDescriptor('wallet-descriptor');
const staticSessionId = `${walletDescriptor}@device-id:1` as StaticSessionId;

const allocatedOutcome: AllocateOwnerQuotaOutcome = { status: 'Allocated', allocatedBytes: 10486 };

const device = mockSuiteDevice({
    id: 'device-id',
    state: {
        staticSessionId,
    },
});

const storageRepository = (storage: SuiteSyncStorage | null) => ({
    get: () => storage,
    set: null,
    delete: null,
});

const defaultSuiteSyncInternalErrorHandlerDeps: NullablePropsRecursive<SuiteSyncInternalErrorHandlerDeps> =
    {
        allocateOwnerQuota: () => Promise.resolve(ok(allocatedOutcome)),
        ensureDelegatedIdentityKey: () => Promise.resolve(ok(delegatedKey)),
        ensureDeviceHasQuota: () => Promise.resolve(ok()),
        getLeftDeviceQuota: () => 50_000,
        suiteSyncUncontrolledErrorHandler: null,
        getSelectedDevice: () => device,
        suiteSyncStorageRepository: { get: null, set: null, delete: null },
    };

describe(createSuiteSyncInternalErrorHandler.name, () => {
    it('propagates a device error when no selected device is available', async () => {
        const deps = createMockDeps<SuiteSyncInternalErrorHandlerDeps>({
            ...defaultSuiteSyncInternalErrorHandlerDeps,
            allocateOwnerQuota: null,
            ensureDelegatedIdentityKey: null,
            ensureDeviceHasQuota: null,
            getLeftDeviceQuota: null,
            suiteSyncUncontrolledErrorHandler: () => undefined,
            getSelectedDevice: () => undefined,
        });

        await createSuiteSyncInternalErrorHandler(deps)({ type: 'RelayQuotaExceeded', ownerId });

        expect(deps.suiteSyncUncontrolledErrorHandler).toHaveBeenCalledWith({
            error: DeviceError('Device not found during handling SuiteSync internal error'),
            device: null,
        });
        expect(deps.ensureDelegatedIdentityKey).not.toHaveBeenCalled();
        expect(deps.ensureDeviceHasQuota).not.toHaveBeenCalled();
        expect(deps.allocateOwnerQuota).not.toHaveBeenCalled();
    });

    it('refreshes device quota and resumes syncing after allocating owner quota for RelayQuotaExceeded', async () => {
        const forceResync = mock<SuiteSyncStorage['forceResync']>(() => Promise.resolve());
        const deps = createMockDeps<SuiteSyncInternalErrorHandlerDeps>({
            ...defaultSuiteSyncInternalErrorHandlerDeps,
            suiteSyncUncontrolledErrorHandler: () => undefined,
            suiteSyncStorageRepository: storageRepository(mockSuiteSyncStorage({ forceResync })),
        });

        await createSuiteSyncInternalErrorHandler(deps)({ type: 'RelayQuotaExceeded', ownerId });

        expect(deps.getLeftDeviceQuota).toHaveBeenCalledWith('device-id');
        expect(deps.ensureDelegatedIdentityKey).toHaveBeenCalledWith({ device });
        expect(deps.ensureDeviceHasQuota).toHaveBeenCalledWith({ device, delegatedKey });
        expect(deps.allocateOwnerQuota).toHaveBeenCalledWith({
            ownerId,
            delegatedKey,
            deviceId: 'device-id',
            walletDescriptor,
            isWriteMode: true,
        });
        expect(deps.suiteSyncUncontrolledErrorHandler).not.toHaveBeenCalled();
        expect(deps.suiteSyncStorageRepository.get).toHaveBeenCalledWith(walletDescriptor);
        expect(forceResync).toHaveBeenCalledTimes(1);
    });

    it('skips prompting the device, allocation, and resync when cached device quota is exhausted', async () => {
        const deps = createMockDeps<SuiteSyncInternalErrorHandlerDeps>({
            ...defaultSuiteSyncInternalErrorHandlerDeps,
            allocateOwnerQuota: null,
            ensureDelegatedIdentityKey: null,
            ensureDeviceHasQuota: null,
            getLeftDeviceQuota: () => 0,
        });

        await createSuiteSyncInternalErrorHandler(deps)({ type: 'RelayQuotaExceeded', ownerId });

        expect(deps.getLeftDeviceQuota).toHaveBeenCalledWith('device-id');
        expect(deps.ensureDelegatedIdentityKey).not.toHaveBeenCalled();
        expect(deps.ensureDeviceHasQuota).not.toHaveBeenCalled();
        expect(deps.allocateOwnerQuota).not.toHaveBeenCalled();
        expect(deps.suiteSyncStorageRepository.get).not.toHaveBeenCalled();
    });

    it('skips resyncing when allocation reports NoQuotaLeft after refreshing server quota', async () => {
        const deps = createMockDeps<SuiteSyncInternalErrorHandlerDeps>({
            ...defaultSuiteSyncInternalErrorHandlerDeps,
            allocateOwnerQuota: () => Promise.resolve(ok({ status: 'NoQuotaLeft' })),
        });

        await createSuiteSyncInternalErrorHandler(deps)({ type: 'RelayQuotaExceeded', ownerId });

        expect(deps.ensureDeviceHasQuota).toHaveBeenCalledWith({ device, delegatedKey });
        expect(deps.allocateOwnerQuota).toHaveBeenCalledTimes(1);
        expect(deps.suiteSyncStorageRepository.get).not.toHaveBeenCalled();
    });

    it('propagates device quota refresh failures without allocating or resyncing', async () => {
        const refreshError: AllocateOwnerQuotaErr = {
            type: 'QuotaManagerCommunicationFailed',
            caused: new Error('quota manager unavailable'),
        };
        const deps = createMockDeps<SuiteSyncInternalErrorHandlerDeps>({
            ...defaultSuiteSyncInternalErrorHandlerDeps,
            allocateOwnerQuota: null,
            ensureDeviceHasQuota: () => Promise.resolve(err(refreshError)),
            suiteSyncUncontrolledErrorHandler: () => undefined,
        });

        await createSuiteSyncInternalErrorHandler(deps)({ type: 'RelayQuotaExceeded', ownerId });

        expect(deps.allocateOwnerQuota).not.toHaveBeenCalled();
        expect(deps.suiteSyncUncontrolledErrorHandler).toHaveBeenCalledWith({
            error: refreshError,
            device,
        });
        expect(deps.suiteSyncStorageRepository.get).not.toHaveBeenCalled();
    });

    it('drops overlapping RelayQuotaExceeded errors for the same owner and unlocks after completion', async () => {
        const forceResync = mock<SuiteSyncStorage['forceResync']>(() => Promise.resolve());
        const allocationGate =
            createDeferred<Result<AllocateOwnerQuotaOutcome, AllocateOwnerQuotaErr>>();
        const allocateOwnerQuota = mock<AllocateOwnerQuota>()
            .mockReturnValueOnce(allocationGate.promise)
            .mockResolvedValueOnce(ok(allocatedOutcome));
        const deps = createMockDeps<SuiteSyncInternalErrorHandlerDeps>({
            ...defaultSuiteSyncInternalErrorHandlerDeps,
            allocateOwnerQuota,
            suiteSyncStorageRepository: storageRepository(mockSuiteSyncStorage({ forceResync })),
        });

        const handleError = createSuiteSyncInternalErrorHandler(deps);

        const first = handleError({ type: 'RelayQuotaExceeded', ownerId });
        await handleError({ type: 'RelayQuotaExceeded', ownerId });

        expect(deps.ensureDelegatedIdentityKey).toHaveBeenCalledTimes(1);

        allocationGate.resolve(ok(allocatedOutcome));
        await first;

        expect(allocateOwnerQuota).toHaveBeenCalledTimes(1);
        expect(forceResync).toHaveBeenCalledTimes(1);

        await handleError({ type: 'RelayQuotaExceeded', ownerId });
        expect(allocateOwnerQuota).toHaveBeenCalledTimes(2);
        expect(forceResync).toHaveBeenCalledTimes(2);
    });

    it('allows concurrent RelayQuotaExceeded handling for different owners', async () => {
        const forceResync = mock<SuiteSyncStorage['forceResync']>(() => Promise.resolve());
        const firstGate =
            createDeferred<Result<AllocateOwnerQuotaOutcome, AllocateOwnerQuotaErr>>();
        const allocateOwnerQuota = mock<AllocateOwnerQuota>()
            .mockReturnValueOnce(firstGate.promise)
            .mockResolvedValueOnce(ok(allocatedOutcome));
        const deps = createMockDeps<SuiteSyncInternalErrorHandlerDeps>({
            ...defaultSuiteSyncInternalErrorHandlerDeps,
            allocateOwnerQuota,
            suiteSyncStorageRepository: storageRepository(mockSuiteSyncStorage({ forceResync })),
        });

        const handleError = createSuiteSyncInternalErrorHandler(deps);

        const first = handleError({ type: 'RelayQuotaExceeded', ownerId });
        await handleError({ type: 'RelayQuotaExceeded', ownerId: otherOwnerId });

        expect(allocateOwnerQuota).toHaveBeenCalledTimes(2);
        expect(forceResync).toHaveBeenCalledTimes(1);

        firstGate.resolve(ok(allocatedOutcome));
        await first;
        expect(forceResync).toHaveBeenCalledTimes(2);
    });

    it('does not resync when wallet storage was removed during the top-up', async () => {
        const deps = createMockDeps<SuiteSyncInternalErrorHandlerDeps>({
            ...defaultSuiteSyncInternalErrorHandlerDeps,
            getLeftDeviceQuota: () => undefined,
            suiteSyncStorageRepository: storageRepository(null),
        });

        await createSuiteSyncInternalErrorHandler(deps)({ type: 'RelayQuotaExceeded', ownerId });

        expect(deps.suiteSyncStorageRepository.get).toHaveBeenCalledWith(walletDescriptor);
    });

    it('propagates delegated key retrieval failures without resyncing', async () => {
        const deviceError: DeviceErrorType = DeviceError('Delegated key failed');
        const deps = createMockDeps<SuiteSyncInternalErrorHandlerDeps>({
            ...defaultSuiteSyncInternalErrorHandlerDeps,
            allocateOwnerQuota: null,
            ensureDelegatedIdentityKey: () => Promise.resolve(err(deviceError)),
            ensureDeviceHasQuota: null,
            suiteSyncUncontrolledErrorHandler: () => undefined,
        });

        await createSuiteSyncInternalErrorHandler(deps)({ type: 'RelayQuotaExceeded', ownerId });

        expect(deps.ensureDeviceHasQuota).not.toHaveBeenCalled();
        expect(deps.allocateOwnerQuota).not.toHaveBeenCalled();
        expect(deps.suiteSyncUncontrolledErrorHandler).toHaveBeenCalledWith({
            error: deviceError,
            device,
        });
        // Without a key there was no top-up, so the relay would reject the writes all over again.
        expect(deps.suiteSyncStorageRepository.get).not.toHaveBeenCalled();
    });

    it('propagates allocation failures without resyncing', async () => {
        const allocationError: AllocateOwnerQuotaErr = {
            type: 'QuotaManagerCommunicationFailed',
            caused: new Error('quota manager failed'),
        };
        const deps = createMockDeps<SuiteSyncInternalErrorHandlerDeps>({
            ...defaultSuiteSyncInternalErrorHandlerDeps,
            allocateOwnerQuota: () => Promise.resolve(err(allocationError)),
            suiteSyncUncontrolledErrorHandler: () => undefined,
        });

        await createSuiteSyncInternalErrorHandler(deps)({ type: 'RelayQuotaExceeded', ownerId });

        expect(deps.suiteSyncUncontrolledErrorHandler).toHaveBeenCalledWith({
            error: allocationError,
            device,
        });
        // The quota is still exhausted, so resyncing would only replay writes into the same
        // rejection instead of leaving the error to be surfaced.
        expect(deps.suiteSyncStorageRepository.get).not.toHaveBeenCalled();
    });

    it('forwards RelayOther errors to the async error handler', async () => {
        const relayError = { type: 'RelayOther', message: 'relay failed' } as const;
        const deps = createMockDeps<SuiteSyncInternalErrorHandlerDeps>({
            ...defaultSuiteSyncInternalErrorHandlerDeps,
            allocateOwnerQuota: null,
            ensureDelegatedIdentityKey: null,
            ensureDeviceHasQuota: null,
            getLeftDeviceQuota: null,
            suiteSyncUncontrolledErrorHandler: () => undefined,
        });

        await createSuiteSyncInternalErrorHandler(deps)(relayError);

        expect(deps.suiteSyncUncontrolledErrorHandler).toHaveBeenCalledWith({
            error: relayError,
            device,
        });
        expect(deps.ensureDelegatedIdentityKey).not.toHaveBeenCalled();
        expect(deps.ensureDeviceHasQuota).not.toHaveBeenCalled();
        expect(deps.allocateOwnerQuota).not.toHaveBeenCalled();
    });
});
