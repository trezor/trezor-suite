import { type SuiteSyncSchema } from '@suite-common/suite-sync-storage';
import {
    type EnsureSubscribedStorage,
    type SubscriptionStorageDep,
    type SuiteSyncListenerDep,
} from '@suite-common/suite-sync-types';
import { parseStaticSessionId } from '@trezor/device-utils';
import { ok } from '@trezor/type-utils';
import { typedObjectValues } from '@trezor/utils';

import { type EnsureStorageDep } from '../storage/createEnsureStorage';
import { createStorageIdFromDeviceStaticSessionId } from '../storage/createStorageIdFromDeviceStaticSessionId';

export type EnsureSubscribedStorageDeps = EnsureStorageDep &
    SubscriptionStorageDep &
    SuiteSyncListenerDep;

/**
 * Responsibility:
 * - Ensure storage changes are subscribed to Redux-facing listeners exactly once.
 */
export const createEnsureSubscribedStorage =
    (deps: EnsureSubscribedStorageDeps): EnsureSubscribedStorage =>
    async ({ deviceStaticSessionId, isWriteMode }): ReturnType<EnsureSubscribedStorage> => {
        const storageResult = await deps.ensureStorage({
            deviceStaticSessionId,
            isWriteMode,
        });

        if (!storageResult.success) {
            return storageResult;
        }

        const { walletDescriptor } = parseStaticSessionId(deviceStaticSessionId);

        const storageId = createStorageIdFromDeviceStaticSessionId(deviceStaticSessionId);

        if (deps.subscriptionStorage.has(storageId)) {
            return storageResult;
        }

        const { data } = storageResult.payload;
        const { suiteSyncListener: listener } = deps;

        // This Type-Map is here to ensure, we won't forget to subscribe new table in a type-safe way
        const unsubscribes: { [K in keyof SuiteSyncSchema]: () => void } = {
            wallets: data.wallets.subscribe({
                onChange: entities =>
                    listener.onEntityChange.wallets(deviceStaticSessionId, entities),
            }),
            accounts: data.accounts.subscribe({
                onChange: entities =>
                    listener.onEntityChange.accounts(deviceStaticSessionId, entities),
            }),
            addresses: data.addresses.subscribe({
                onChange: entities =>
                    listener.onEntityChange.addresses(deviceStaticSessionId, entities),
            }),
            outputs: data.outputs.subscribe({
                onChange: entities =>
                    listener.onEntityChange.outputs(deviceStaticSessionId, entities),
            }),
            contacts: data.contacts.subscribe({
                onChange: entities =>
                    listener.onEntityChange.contacts(deviceStaticSessionId, entities),
            }),
            contactAddresses: data.contactAddresses.subscribe({
                onChange: entities =>
                    listener.onEntityChange.contactAddresses(deviceStaticSessionId, entities),
            }),
            issuedContactAddresses: data.issuedContactAddresses.subscribe({
                onChange: entities =>
                    listener.onEntityChange.issuedContactAddresses(deviceStaticSessionId, entities),
            }),
        };

        deps.subscriptionStorage.add({
            storageId,
            unsubscribe: () => {
                typedObjectValues(unsubscribes).forEach(unsubscribe => unsubscribe());
                listener.onUnsubscribe({ walletDescriptor });
            },
        });

        return ok(storageResult.payload);
    };
