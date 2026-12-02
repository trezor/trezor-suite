import { type Dispatch, type UnknownAction } from '@reduxjs/toolkit';

import { type PlatformEncryptionDep } from '@suite-common/platform-encryption';
import { notificationsActions } from '@suite-common/toast-notifications';
import { type WithServices, createThunk } from '@trezor/redux-utils';

import { type DbDep } from '#src/storage/Db';
import { encryptPlaintextWalletRecords } from '#src/storage/encryptedWalletRecords';
import { type BioAuthDep } from '#src/support/bioAuth/bioAuth';

import { bioAuthActions } from './bioAuthActions';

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

export const initBioAuthThunk = createThunk<void, void, { extra: InitBioAuthThunkDeps }>(
    `${BIO_AUTH_PREFIX}/init`,
    (_args, { dispatch, extra }) => {
        const { bioAuth } = extra.services;

        bioAuth.getSettings().then(settings => {
            dispatch(bioAuthActions.setBioAuthEnabled(settings.enabled));
        });

        const onBioAuthAvailable = (available: boolean) => {
            dispatch(bioAuthActions.setIsBioAuthAvailable(available));
            // ensure this api is called regardlesss if the bio auth is available or not
            bioAuth.isValidated().then(validated => {
                dispatch(bioAuthActions.setIsBioAuthValidationRequired(!validated));
            });
        };

        // We don't know what will be faster, BioAuthModule may initialize before or after this thunk.
        // Fetch api availability if BioAuthModule is initialized (though it may never become available, depending on the system)
        bioAuth.isAvailable().then(onBioAuthAvailable);

        // If BioAuthModule initializes later, it will emit an event, which will be caught here
        bioAuth.subscribe({
            onSettingsChanged: settings => {
                dispatch(bioAuthActions.setBioAuthEnabled(settings.enabled));
            },
            onAvailabilityChanged: onBioAuthAvailable,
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

        await extra.services.bioAuth.setSettings({ enabled: payload });

        // The wallets saved so far are in plaintext, so they are encrypted with the new key right away
        // instead of at the next startup.
        if (payload && extra.services.db.isAccessible()) {
            await encryptPlaintextWalletRecords(extra.services).catch(error =>
                console.error('Bio auth: encrypting the stored wallets failed', error),
            );
        }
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
