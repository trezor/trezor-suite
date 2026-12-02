import { type Dispatch, type UnknownAction } from '@reduxjs/toolkit';

import { type PlatformEncryptionDep } from '@suite-common/platform-encryption';
import { notificationsActions } from '@suite-common/toast-notifications';
import { type WithServices, createThunk } from '@trezor/redux-utils';

import { type DbDep } from '#src/storage/Db';
import {
    encryptPlaintextWalletRecords,
    loadEncryptedWalletRecords,
} from '#src/storage/encryptedWalletRecords';
import { type BioAuthDep } from '#src/support/bioAuth/bioAuth';

import { bioAuthActions } from './bioAuthActions';
import { resaveWalletRecords } from './storageActions';

const BIO_AUTH_PREFIX = '@suite/bioAuth';

// NotAllowedError is how a browser reports a dismissed passkey prompt.
const KNOWN_ERROR_MESSAGES = [
    'Authentication canceled.',
    'Authentication cancelled.',
    'NotAllowedError',
];

const handleError = (error: string, dispatch: Dispatch<UnknownAction>, message: string) => {
    if (KNOWN_ERROR_MESSAGES.some(knownErrorMessage => error.includes(knownErrorMessage))) {
        // NOTE: known error message
        return;
    }
    dispatch(
        notificationsActions.addToast({
            type: 'error',
            error: message,
        }),
    );
};

type InitBioAuthThunkDeps = WithServices<BioAuthDep>;

/** Mirrors the bio auth service in the store, returns the unsubscribe. */
export const initBioAuthThunk = createThunk<() => void, void, { extra: InitBioAuthThunkDeps }>(
    `${BIO_AUTH_PREFIX}/init`,
    (_args, { dispatch, extra }) => {
        const { bioAuth } = extra.services;

        dispatch(bioAuthActions.setBioAuthEnabled(bioAuth.isEnabled()));
        dispatch(bioAuthActions.setIsBioAuthValidationRequired(!bioAuth.isValidated()));
        bioAuth.isAvailable().then(available => {
            dispatch(bioAuthActions.setIsBioAuthAvailable(available));
        });

        return bioAuth.subscribe({
            onSettingsChanged: settings => {
                dispatch(bioAuthActions.setBioAuthEnabled(settings.enabled));
            },
            onAvailabilityChanged: available => {
                dispatch(bioAuthActions.setIsBioAuthAvailable(available));
            },
            onValidationChanged: validated => {
                dispatch(bioAuthActions.setIsBioAuthValidationRequired(!validated));
            },
        });
    },
);

interface RequestBioAuthChangeThunkParams {
    payload: boolean;
    messageSuccess: string;
    messageError: string;
}

type RequestBioAuthChangeThunkDeps = WithServices<BioAuthDep & DbDep & PlatformEncryptionDep>;

export const requestBioAuthChangeThunk = createThunk<
    void,
    RequestBioAuthChangeThunkParams,
    { extra: RequestBioAuthChangeThunkDeps }
>(
    `${BIO_AUTH_PREFIX}/requestBioAuthChangeThunk`,
    async ({ payload, messageSuccess, messageError }, { dispatch, extra }) => {
        if (!(await extra.services.bioAuth.isAvailable())) {
            dispatch(
                notificationsActions.addToast({
                    type: 'error',
                    error: 'Biometric authentication not available',
                }),
            );

            return;
        }

        const result = await extra.services.bioAuth.validate({
            message: messageSuccess,
        });
        if (!result.success) {
            return handleError(result.message, dispatch, messageError);
        }

        const { bioAuth, db } = extra.services;
        if (payload) {
            await bioAuth.setEnabled(true);

            // The wallets saved so far are in plaintext, so they are encrypted with the new key
            // right away instead of at the next startup.
            if (db.isAccessible()) {
                await encryptPlaintextWalletRecords(extra.services).catch(error =>
                    console.error('Bio auth: encrypting the stored wallets failed', error),
                );
            }

            return;
        }

        if (!db.isAccessible()) {
            await bioAuth.setEnabled(false);

            return;
        }

        // Once turned off, the passkey no longer decrypts, so the wallets are decrypted while it does
        // and stored again with what remains: the keychain on desktop, plaintext on web.
        const walletRecords = await loadEncryptedWalletRecords(extra.services);
        if (!walletRecords.success) {
            return handleError(walletRecords.error.type, dispatch, messageError);
        }

        await bioAuth.setEnabled(false);
        await resaveWalletRecords(extra.services, walletRecords.payload).catch(error =>
            console.error('Bio auth: storing the wallets again failed', error),
        );
    },
);

interface RequestBioAuthValidationThunkParams {
    messageSuccess: string;
    messageError: string;
}

type RequestBioAuthValidationThunkDeps = WithServices<BioAuthDep>;

export const requestBioAuthValidationThunk = createThunk<
    void,
    RequestBioAuthValidationThunkParams,
    { extra: RequestBioAuthValidationThunkDeps }
>(
    `${BIO_AUTH_PREFIX}/validateAuth`,
    async ({ messageSuccess, messageError }, { dispatch, extra }) => {
        if (!(await extra.services.bioAuth.isAvailable())) {
            dispatch(
                notificationsActions.addToast({
                    type: 'error',
                    error: 'Biometric authentication not available',
                }),
            );

            return;
        }

        dispatch(bioAuthActions.setCancelled(false));

        const result = await extra.services.bioAuth.validate({
            message: messageSuccess,
        });
        if (!result.success) {
            dispatch(bioAuthActions.setCancelled(true));

            return handleError(result.message, dispatch, messageError);
        }
    },
);
