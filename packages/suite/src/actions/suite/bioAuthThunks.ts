import { type Dispatch, type UnknownAction } from '@reduxjs/toolkit';

import { type DesktopApiDep } from '@suite/desktop-app-api';
import { notificationsActions } from '@suite-common/toast-notifications';
import { type WithServices, createThunk } from '@trezor/redux-utils';

import { bioAuthActions } from './bioAuthActions';

const BIO_AUTH_PREFIX = '@suite/bioAuth';

const KNOWN_ERROR_MESSAGES = ['Authentication canceled.', 'Authentication cancelled.'];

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

type InitBioAuthThunkDeps = WithServices<
    DesktopApiDep<'getBioAuthSettings' | 'on' | 'getBioAuthStatus' | 'isBioAuthAvailable'>
>;

export const initBioAuthThunk = createThunk<void, void, { extra: InitBioAuthThunkDeps }>(
    `${BIO_AUTH_PREFIX}/init`,
    (_args, { dispatch, extra }) => {
        // only fetches settings from electron-store, not dependent on BioAuthModule, see bio-auth/get-bio-auth-settings
        extra.services.desktopApi.getBioAuthSettings().then(settings => {
            dispatch(bioAuthActions.setBioAuthEnabled(settings.enabled));
        });
        extra.services.desktopApi.on('bio-auth/settings-changed', settings => {
            dispatch(bioAuthActions.setBioAuthEnabled(settings.enabled));
        });

        const onBioAuthAvailable = (available: boolean) => {
            dispatch(bioAuthActions.setIsBioAuthAvailable(available));
            // ensure this api is called regardlesss if the bio auth is available or not
            extra.services.desktopApi
                .getBioAuthStatus()
                .then(validated => {
                    dispatch(bioAuthActions.setIsBioAuthValidationRequired(!validated));
                })
                .catch(() => {
                    // Unknown validation status must not unlock the app.
                    dispatch(bioAuthActions.setIsBioAuthValidationRequired(true));
                });
        };

        // We don't know what will be faster, BioAuthModule may initialize before or after this thunk.
        // Fetch api availability if BioAuthModule is initialized (though it may never become available, depending on the system)
        extra.services.desktopApi.isBioAuthAvailable().then(onBioAuthAvailable);

        // If BioAuthModule initializes later, it will emit an event, which will be caught here
        extra.services.desktopApi.on('bio-auth/bio-auth-availability-changed', onBioAuthAvailable);
        extra.services.desktopApi.on('bio-auth/validation-status-changed', validated => {
            dispatch(bioAuthActions.setIsBioAuthValidationRequired(!validated));
        });
    },
);

interface RequestBioAuthChangeThunkParams {
    payload: boolean;
    messageSuccess: string;
    messageError: string;
}

type RequestBioAuthChangeThunkDeps = WithServices<
    DesktopApiDep<'isBioAuthAvailable' | 'validateBioAuth' | 'setBioAuthSettings'>
>;

export const requestBioAuthChangeThunk = createThunk<
    void,
    RequestBioAuthChangeThunkParams,
    { extra: RequestBioAuthChangeThunkDeps }
>(
    `${BIO_AUTH_PREFIX}/requestBioAuthChangeThunk`,
    async ({ payload, messageSuccess, messageError }, { dispatch, extra }) => {
        if (!(await extra.services.desktopApi.isBioAuthAvailable())) {
            dispatch(
                notificationsActions.addToast({
                    type: 'error',
                    error: 'Biometric authentication not available',
                }),
            );

            return;
        }

        const result = await extra.services.desktopApi.validateBioAuth({
            message: messageSuccess,
        });
        if (!result.success) {
            return handleError(result.message, dispatch, messageError);
        } else {
            await extra.services.desktopApi.setBioAuthSettings({ enabled: payload });
        }
    },
);

interface RequestBioAuthValidationThunkParams {
    messageSuccess: string;
    messageError: string;
}

type RequestBioAuthValidationThunkDeps = WithServices<
    DesktopApiDep<'isBioAuthAvailable' | 'validateBioAuth'>
>;

export const requestBioAuthValidationThunk = createThunk<
    void,
    RequestBioAuthValidationThunkParams,
    { extra: RequestBioAuthValidationThunkDeps }
>(
    `${BIO_AUTH_PREFIX}/validateAuth`,
    async ({ messageSuccess, messageError }, { dispatch, extra }) => {
        if (!(await extra.services.desktopApi.isBioAuthAvailable())) {
            dispatch(
                notificationsActions.addToast({
                    type: 'error',
                    error: 'Biometric authentication not available',
                }),
            );

            return;
        }

        dispatch(bioAuthActions.setCancelled(false));

        const result = await extra.services.desktopApi.validateBioAuth({
            message: messageSuccess,
        });
        if (!result.success) {
            dispatch(bioAuthActions.setCancelled(true));

            return handleError(result.message, dispatch, messageError);
        }
    },
);
