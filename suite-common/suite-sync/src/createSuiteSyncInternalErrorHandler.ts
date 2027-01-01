import { type EnsureDelegatedIdentityKeyDep } from '@suite-common/delegated-identity-key-types';
import { isTrezorDeviceWithState } from '@suite-common/device';
import {
    type AllocateOwnerQuotaDep,
    type EnsureDeviceHasQuotaDep,
    type GetLeftDeviceQuotaDep,
} from '@suite-common/suite-sync-quota-manager';
import {
    type Errors,
    type SuiteSyncInternalErrorHandler,
    type SuiteSyncStorageRepositoryDep,
} from '@suite-common/suite-sync-types';
import { type TrezorDevice, asDelegatedIdentityKey } from '@suite-common/suite-types';
import { DeviceError } from '@trezor/device';
import { parseStaticSessionId } from '@trezor/device-utils';
import { exhaustive } from '@trezor/type-utils';
import { createTryLock } from '@trezor/utils';

import { createStorageIdFromDeviceStaticSessionId } from './storage/createStorageIdFromDeviceStaticSessionId';
import { type SuiteSyncUncontrolledErrorHandlerDep } from './suiteSyncUncontrolledErrorHandler';

type GetSelectedDevice = () => TrezorDevice | undefined;

export type SuiteSyncInternalErrorHandlerDeps = AllocateOwnerQuotaDep &
    EnsureDelegatedIdentityKeyDep &
    EnsureDeviceHasQuotaDep &
    GetLeftDeviceQuotaDep &
    SuiteSyncStorageRepositoryDep &
    SuiteSyncUncontrolledErrorHandlerDep &
    // Todo: temporary, see: https://github.com/trezor/trezor-suite/issues/27049
    { getSelectedDevice: GetSelectedDevice };

/**
 * Responsibility of this service is to map errors from Storage to the SuiteSync
 * and QuotaManager.
 *
 * For example: When RelayQuotaExceeded it shall try to increase it, and map other
 *              errors and propagate them upstream.
 */
export const createSuiteSyncInternalErrorHandler = (
    deps: SuiteSyncInternalErrorHandlerDeps,
): SuiteSyncInternalErrorHandler => {
    const tryLock = createTryLock();

    return async (error: Errors) => {
        const { type } = error;

        // Todo: ------ this shall be REFACTORED OUT! [https://github.com/trezor/trezor-suite/issues/27049] ------
        const device = deps.getSelectedDevice();

        if (!device || !isTrezorDeviceWithState(device)) {
            // Temporary, no better error
            deps.suiteSyncUncontrolledErrorHandler({
                error: DeviceError('Device not found during handling SuiteSync internal error'),
                device: null,
            });

            return;
        }

        // Todo: ------ end of temporary code ------

        switch (type) {
            case 'RelayQuotaExceeded':
                // Several quota errors can arrive at once while we are already topping up this
                // owner. Ignore extra ones instead of queueing them, otherwise we would ask the
                // user to confirm the same top-up again right after the first one finishes.
                await tryLock(async () => {
                    const leftDeviceQuota = deps.getLeftDeviceQuota(device.id);

                    if (leftDeviceQuota !== undefined && leftDeviceQuota <= 0) {
                        return;
                    }

                    const delegatedKey = await deps.ensureDelegatedIdentityKey({ device });

                    if (!delegatedKey.success) {
                        deps.suiteSyncUncontrolledErrorHandler({
                            error: delegatedKey.error,
                            device,
                        });

                        return;
                    }

                    const delegatedKeyPayload = asDelegatedIdentityKey(delegatedKey.payload);
                    const deviceQuotaResult = await deps.ensureDeviceHasQuota({
                        device,
                        delegatedKey: delegatedKeyPayload,
                    });

                    if (!deviceQuotaResult.success) {
                        deps.suiteSyncUncontrolledErrorHandler({
                            error: deviceQuotaResult.error,
                            device,
                        });

                        return;
                    }

                    const { walletDescriptor } = parseStaticSessionId(device.state.staticSessionId);
                    const result = await deps.allocateOwnerQuota({
                        ownerId: error.ownerId,
                        delegatedKey: delegatedKeyPayload,
                        deviceId: device.id,
                        walletDescriptor,
                        isWriteMode: true, // This happens during Evolu Sync, so it is always write-mode: true
                    });

                    if (!result.success) {
                        deps.suiteSyncUncontrolledErrorHandler({ error: result.error, device });

                        return;
                    }

                    if (result.payload.status === 'NoQuotaLeft') {
                        return;
                    }

                    const storageId = createStorageIdFromDeviceStaticSessionId(
                        device.state.staticSessionId,
                    );
                    const storage = deps.suiteSyncStorageRepository.get(storageId);

                    // Retry the rejected label now that the relay has enough quota.
                    await storage?.forceResync();
                }, error.ownerId);

                return;

            case 'RelayOther':
                deps.suiteSyncUncontrolledErrorHandler({ error, device });

                return;

            default:
                return exhaustive(type);
        }
    };
};
