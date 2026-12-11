import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';
import { type Dispatch } from '@reduxjs/toolkit';

import { selectAllDeviceStaticIds } from '@suite-common/device';
import { type PlatformEncryptionDep } from '@suite-common/platform-encryption';
import {
    type WithSuiteSyncAndDeviceState,
    createLoadSuiteSyncOwnerFromState,
    selectSuiteSyncOwnerForDeviceStaticId,
} from '@suite-common/suite-sync';
import { type StaticSessionId } from '@trezor/connect';

/** wardd keys a wallet's store by this hash of the WARD owner secret, never by the secret. */
export const getWardOwnerKey = (wardOwnerSecret: string) =>
    bytesToHex(sha256(utf8ToBytes(wardOwnerSecret.toLowerCase())));

export type ResolveWardOwnerDeps = {
    getState: () => WithSuiteSyncAndDeviceState;
    dispatch: Dispatch;
} & PlatformEncryptionDep;

export type ResolveWardOwnerParams = {
    ownerKey: string;
};

/**
 * The WARD owner secret whose owner key is `ownerKey`, derived from the Suite Sync owner of a
 * device in state, or null when no such device derives it.
 *
 * The secret is returned for the caller to open the owner's store with. Keep it nowhere else, and
 * never in an action, a log or an error.
 */
export type ResolveWardOwner = (params: ResolveWardOwnerParams) => Promise<string | null>;

export type ResolveWardOwnerDep = {
    resolveWardOwner: ResolveWardOwner;
};

/**
 * wardd asks for a store by owner key, so the secret never crosses to the renderer, and the
 * renderer serves only the owners its own devices derive.
 */
export const createResolveWardOwner = (deps: ResolveWardOwnerDeps): ResolveWardOwner => {
    const loadSuiteSyncOwnerFromState = createLoadSuiteSyncOwnerFromState({
        dispatch: deps.dispatch,
        platformEncryption: deps.platformEncryption,
        getDeviceSuiteSyncOwner: deviceStaticId =>
            selectSuiteSyncOwnerForDeviceStaticId(deps.getState(), deviceStaticId),
    });

    // Each Suite Sync owner is decrypted once to learn which owner key it derives; only the
    // owner key is kept. Keyed by the encrypted owner, so a replaced owner is derived again.
    let ownerKeysByEncryptedOwner = new Map<string, string>();

    const deriveDeviceWardOwnerSecret = async (deviceStaticId: StaticSessionId) => {
        const suiteSyncOwner = await loadSuiteSyncOwnerFromState({ deviceStaticId });

        if (suiteSyncOwner === null) {
            return null;
        }

        // Imported on use: it brings a part of Evolu, which Suite keeps out of its initial bundle.
        const { deriveWardOwnerSecret } =
            await import('@trezor/connect-core/src/ward/deriveWardOwnerSecret');

        try {
            return deriveWardOwnerSecret(suiteSyncOwner.ownerSecret);
        } catch {
            // Not a 64-byte node, so it derives no WARD owner.
            return null;
        }
    };

    return async ({ ownerKey }) => {
        const devices = selectAllDeviceStaticIds(deps.getState()).flatMap(deviceStaticId => {
            const encryptedOwner = selectSuiteSyncOwnerForDeviceStaticId(
                deps.getState(),
                deviceStaticId,
            );

            return encryptedOwner === null ? [] : [{ deviceStaticId, encryptedOwner }];
        });

        // Owners that left the state are forgotten.
        ownerKeysByEncryptedOwner = new Map(
            devices.flatMap(({ encryptedOwner }) => {
                const knownOwnerKey = ownerKeysByEncryptedOwner.get(encryptedOwner);

                return knownOwnerKey === undefined ? [] : [[encryptedOwner, knownOwnerKey]];
            }),
        );

        // Devices known to derive the owner key go first, so a known owner costs one decrypt.
        const candidates = [
            ...devices.filter(
                ({ encryptedOwner }) => ownerKeysByEncryptedOwner.get(encryptedOwner) === ownerKey,
            ),
            ...devices.filter(
                ({ encryptedOwner }) => !ownerKeysByEncryptedOwner.has(encryptedOwner),
            ),
        ];

        for (const { deviceStaticId, encryptedOwner } of candidates) {
            const wardOwnerSecret = await deriveDeviceWardOwnerSecret(deviceStaticId);

            if (wardOwnerSecret !== null) {
                const derivedOwnerKey = getWardOwnerKey(wardOwnerSecret);

                ownerKeysByEncryptedOwner.set(encryptedOwner, derivedOwnerKey);

                if (derivedOwnerKey === ownerKey) {
                    return wardOwnerSecret;
                }
            }
        }

        return null;
    };
};
