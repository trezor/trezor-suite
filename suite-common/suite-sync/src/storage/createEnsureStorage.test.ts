import {
    type SuiteSyncOwner,
    asSuiteSyncOwnerId,
    asSuiteSyncOwnerSecretHex,
} from '@suite-common/suite-sync-storage';
import { asDelegatedIdentityKey } from '@suite-common/suite-types';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import type { StaticSessionId } from '@trezor/connect';
import { createMockDeps, mock } from '@trezor/dependency-injection';
import { DeviceNotConnectedError } from '@trezor/device';
import { LazyLoadingError } from '@trezor/lazy-loading';
import { err, ok } from '@trezor/type-utils';

import { createSuiteSyncStorageMock } from '../../mocks/mockCreateSuiteSyncStorage';
import { SuiteSyncUnavailableOnDeviceError } from '../createEnsureSuiteSyncKeys';
import type { EnsureStorageDeps } from './createEnsureStorage';
import { createEnsureStorage } from './createEnsureStorage';

const OWNER_ABCD: SuiteSyncOwner = {
    ownerId: asSuiteSyncOwnerId('owner-id-abcd'),
    ownerSecret: asSuiteSyncOwnerSecretHex('owner-secret-abcd'),
};

const DELEGATED_KEY = asDelegatedIdentityKey('delegated-key-abcd');

const deviceStaticSessionId: StaticSessionId = '1@2:3';

describe(createEnsureStorage.name, () => {
    it('returns existing storage when the cached storage is allowed', async () => {
        const existingStorage = createSuiteSyncStorageMock();

        const deps = createMockDeps<EnsureStorageDeps>({
            getRelayUrl: () => 'wss://default-relay.example.com',
            getOwnerHasAllowance: () => true,
            suiteSyncStorageRepository: {
                get: () => existingStorage,
                set: null,
                delete: null,
            },
            createSuiteStorage: null,
            ensureSuiteSyncKeys: null,
            ensureQuota: null,
            getDeviceForStaticSessionId: null,
        });

        const result = await createEnsureStorage(deps)({
            deviceStaticSessionId,
            isWriteMode: false,
        });

        expect(result).toEqual(ok(existingStorage));
        expect(deps.suiteSyncStorageRepository.get).toHaveBeenCalled();
        expect(deps.createSuiteStorage).not.toHaveBeenCalled();
        expect(deps.ensureSuiteSyncKeys).not.toHaveBeenCalled();
        expect(deps.getDeviceForStaticSessionId).not.toHaveBeenCalled();
    });

    it('returns existing storage when it is already in repository and when write mode is on', async () => {
        const existingStorage = createSuiteSyncStorageMock({
            updateRelayUrl: mock(() => Promise.resolve()),
        });
        const device = mockSuiteDevice();

        const deps = createMockDeps<EnsureStorageDeps>({
            getRelayUrl: () => 'wss://default-relay.example.com',
            getOwnerHasAllowance: () => false,
            suiteSyncStorageRepository: {
                get: () => existingStorage,
                set: null,
                delete: null,
            },
            createSuiteStorage: null,
            ensureSuiteSyncKeys: () =>
                Promise.resolve(ok({ owner: OWNER_ABCD, delegatedKey: DELEGATED_KEY })),
            ensureQuota: () => Promise.resolve(ok(undefined)),
            getDeviceForStaticSessionId: () => device,
        });

        const result = await createEnsureStorage(deps)({
            deviceStaticSessionId,
            isWriteMode: true,
        });

        expect(result).toEqual(ok(existingStorage));
        expect(deps.suiteSyncStorageRepository.get).toHaveBeenCalled();
        expect(deps.createSuiteStorage).not.toHaveBeenCalled();
        expect(deps.ensureSuiteSyncKeys).toHaveBeenCalled();
        expect(deps.getDeviceForStaticSessionId).toHaveBeenCalled();
    });

    it('returns error when device is not found', async () => {
        const deps = createMockDeps<EnsureStorageDeps>({
            getRelayUrl: () => 'wss://default-relay.example.com',
            getOwnerHasAllowance: null,
            suiteSyncStorageRepository: {
                get: () => null,
                set: null,
                delete: null,
            },
            createSuiteStorage: null,
            ensureSuiteSyncKeys: null,
            ensureQuota: null,
            getDeviceForStaticSessionId: () => null,
        });

        const result = await createEnsureStorage(deps)({
            deviceStaticSessionId,
            isWriteMode: false,
        });

        expect(result.success).toBe(false);
        expect(!result.success && result.error.type).toBe('SuiteSyncUnavailableOnDeviceError');
        expect(deps.getDeviceForStaticSessionId).toHaveBeenCalledWith(deviceStaticSessionId);
        expect(deps.ensureSuiteSyncKeys).not.toHaveBeenCalled();
        expect(deps.createSuiteStorage).not.toHaveBeenCalled();
    });

    it('returns error when ensureSuiteSyncKeys fails', async () => {
        const device = mockSuiteDevice();
        const refreshError = err(SuiteSyncUnavailableOnDeviceError());

        const deps = createMockDeps<EnsureStorageDeps>({
            getRelayUrl: () => 'wss://default-relay.example.com',
            getOwnerHasAllowance: null,
            suiteSyncStorageRepository: {
                get: () => null,
                set: null,
                delete: null,
            },
            createSuiteStorage: null,
            ensureSuiteSyncKeys: () => Promise.resolve(refreshError),
            ensureQuota: null,
            getDeviceForStaticSessionId: () => device,
        });

        const result = await createEnsureStorage(deps)({
            deviceStaticSessionId,
            isWriteMode: false,
        });

        expect(result).toBe(refreshError);
        expect(deps.getDeviceForStaticSessionId).toHaveBeenCalledWith(deviceStaticSessionId);
        expect(deps.ensureSuiteSyncKeys).toHaveBeenCalledWith({ device });
        expect(deps.createSuiteStorage).not.toHaveBeenCalled();
    });

    it('calls ensureQuota with correct params after ensureSuiteSyncKeys succeeds', async () => {
        const device = mockSuiteDevice();
        const newStorage = createSuiteSyncStorageMock({
            updateRelayUrl: mock(() => Promise.resolve()),
        });

        const deps = createMockDeps<EnsureStorageDeps>({
            getRelayUrl: () => 'wss://default-relay.example.com',
            getOwnerHasAllowance: null,
            suiteSyncStorageRepository: {
                get: () => null,
                set: mock(() => {}),
                delete: null,
            },
            createSuiteStorage: () => Promise.resolve(ok(newStorage)),
            ensureSuiteSyncKeys: () =>
                Promise.resolve(ok({ owner: OWNER_ABCD, delegatedKey: DELEGATED_KEY })),
            ensureQuota: () => Promise.resolve(ok(undefined)),
            getDeviceForStaticSessionId: () => device,
        });

        await createEnsureStorage(deps)({
            deviceStaticSessionId,
            isWriteMode: false,
        });

        expect(deps.ensureQuota).toHaveBeenCalledWith({
            deviceStaticSessionId,
            delegatedKey: DELEGATED_KEY,
            owner: OWNER_ABCD,
            isWriteMode: false,
        });
    });

    it('creates and stores new storage when all dependencies succeed', async () => {
        const device = mockSuiteDevice();
        const newStorage = createSuiteSyncStorageMock({
            updateRelayUrl: mock(() => Promise.resolve()),
        });

        const deps = createMockDeps<EnsureStorageDeps>({
            getRelayUrl: () => 'wss://default-relay.example.com',
            getOwnerHasAllowance: null,
            suiteSyncStorageRepository: {
                get: () => null,
                set: mock(() => {}),
                delete: null,
            },
            createSuiteStorage: () => Promise.resolve(ok(newStorage)),
            ensureSuiteSyncKeys: () =>
                Promise.resolve(ok({ owner: OWNER_ABCD, delegatedKey: DELEGATED_KEY })),
            ensureQuota: () => Promise.resolve(ok(undefined)),
            getDeviceForStaticSessionId: () => device,
        });

        const result = await createEnsureStorage(deps)({
            deviceStaticSessionId,
            isWriteMode: false,
        });

        expect(result).toEqual(ok(newStorage));
        expect(deps.getDeviceForStaticSessionId).toHaveBeenCalledWith(deviceStaticSessionId);
        expect(deps.ensureSuiteSyncKeys).toHaveBeenCalledWith({ device });
        expect(deps.createSuiteStorage).toHaveBeenCalledWith({
            suiteSyncOwner: OWNER_ABCD,
        });
        expect(newStorage.updateRelayUrl).toHaveBeenCalledWith('wss://default-relay.example.com');
        expect(deps.suiteSyncStorageRepository.set).toHaveBeenCalled();
    });

    it('returns the LazyLoadingError when the storage library fails to load', async () => {
        const device = mockSuiteDevice();

        const deps = createMockDeps<EnsureStorageDeps>({
            getRelayUrl: null,
            getOwnerHasAllowance: null,
            suiteSyncStorageRepository: {
                get: () => null,
                set: null,
                delete: null,
            },
            createSuiteStorage: () =>
                Promise.resolve(err(LazyLoadingError('Failed to start Evolu: network error'))),
            ensureSuiteSyncKeys: () =>
                Promise.resolve(ok({ owner: OWNER_ABCD, delegatedKey: DELEGATED_KEY })),
            ensureQuota: null,
            getDeviceForStaticSessionId: () => device,
        });

        const result = await createEnsureStorage(deps)({
            deviceStaticSessionId,
            isWriteMode: false,
        });

        expect(result).toEqual(err(LazyLoadingError('Failed to start Evolu: network error')));
        expect(deps.ensureQuota).not.toHaveBeenCalled();
        expect(deps.suiteSyncStorageRepository.set).not.toHaveBeenCalled();
    });

    it('returns DeviceNotConnectedError from ensureQuota without keeping the storage', async () => {
        const device = mockSuiteDevice();
        const error = DeviceNotConnectedError('Device not connected');

        const deps = createMockDeps<EnsureStorageDeps>({
            getRelayUrl: null,
            getOwnerHasAllowance: null,
            suiteSyncStorageRepository: {
                get: () => null,
                set: null,
                delete: null,
            },
            createSuiteStorage: () => Promise.resolve(ok(createSuiteSyncStorageMock())),
            ensureSuiteSyncKeys: () =>
                Promise.resolve(ok({ owner: OWNER_ABCD, delegatedKey: DELEGATED_KEY })),
            ensureQuota: () => Promise.resolve(err(error)),
            getDeviceForStaticSessionId: () => device,
        });

        const result = await createEnsureStorage(deps)({
            deviceStaticSessionId,
            isWriteMode: false,
        });

        expect(result).toEqual(err(error));
        expect(deps.suiteSyncStorageRepository.set).not.toHaveBeenCalled();
    });

    it('calls updateRelayUrl with the relay URL from getRelayUrl', async () => {
        const device = mockSuiteDevice();

        const newStorage = createSuiteSyncStorageMock({
            updateRelayUrl: mock(() => Promise.resolve()),
        });

        const deps = createMockDeps<EnsureStorageDeps>({
            getRelayUrl: () => 'wss://custom-relay.example.com',
            getOwnerHasAllowance: null,
            suiteSyncStorageRepository: {
                get: () => null,
                set: mock(() => {}),
                delete: null,
            },
            createSuiteStorage: () => Promise.resolve(ok(newStorage)),
            ensureSuiteSyncKeys: () =>
                Promise.resolve(ok({ owner: OWNER_ABCD, delegatedKey: DELEGATED_KEY })),
            ensureQuota: () => Promise.resolve(ok(undefined)),
            getDeviceForStaticSessionId: () => device,
        });

        await createEnsureStorage(deps)({ deviceStaticSessionId, isWriteMode: false });

        expect(deps.createSuiteStorage).toHaveBeenCalledWith({
            suiteSyncOwner: OWNER_ABCD,
        });
        expect(newStorage.updateRelayUrl).toHaveBeenCalledWith('wss://custom-relay.example.com');
    });
});
