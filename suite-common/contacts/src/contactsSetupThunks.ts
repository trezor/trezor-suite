import { type DeviceRootState } from '@suite-common/device';
import {
    type WithSuiteSyncAndDeviceState,
    selectSuiteSyncOwnerForDeviceStaticId,
} from '@suite-common/suite-sync';
import {
    type EnsureWalletSuiteSyncOnDep,
    type EnsureWalletSuiteSyncOnErrors,
    type TurnOnSuiteSyncDep,
} from '@suite-common/suite-sync-types';
import TrezorConnect from '@trezor/connect';
import { type WithServices, createThunk } from '@trezor/redux-utils';
import { type Result, err, exhaustive, ok } from '@trezor/type-utils';

import { type ContactsError, getContactsErrorFromConnect } from './contactsErrors';
import { CONTACTS_ACTION_PREFIX, getContactsDevice } from './contactsThunkHelpers';

// The setup reads what is still missing from the state, so an outcome it shows anyway is no error.
const getContactsSuiteSyncResult = (
    error: EnsureWalletSuiteSyncOnErrors,
): Result<void, ContactsError> => {
    switch (error.type) {
        // The quota is allocated on the first contact write, which SuiteSyncTurnOnModal treats as
        // success too. Too old firmware is what the setup itself says next.
        case 'WriteModeRequiredForAllocation':
        case 'SuiteSyncFirmwareUpgradeNeededDeviceErrorType':
            return ok();
        case 'DeviceCancelled':
            return err({ type: 'Cancelled' });
        case 'DeviceNotConnectedError':
            return err({ type: 'NoDevice' });
        case 'DeviceError':
        case 'SuiteSyncUnavailableOnDeviceError':
        case 'QuotaManagerCommunicationFailed':
        case 'LazyLoadingError':
            return err({ type: 'SuiteSyncFailed', error });
        default:
            return exhaustive(error);
    }
};

type TurnOnContactsSuiteSyncThunkState = WithSuiteSyncAndDeviceState;

type TurnOnContactsSuiteSyncThunkDeps = WithServices<{
    suiteSync: TurnOnSuiteSyncDep & EnsureWalletSuiteSyncOnDep;
}>;

/**
 * Turns Suite Sync on for the selected wallet, the same call as choosing Suite Sync for labeling in
 * Settings. With Suite Sync on already, that call gets no keys, so the wallet asks for its own.
 * Contacts live in the wallet's Suite Sync.
 */
export const turnOnContactsSuiteSyncThunk = createThunk<
    Result<void, ContactsError>,
    void,
    { state: TurnOnContactsSuiteSyncThunkState; extra: TurnOnContactsSuiteSyncThunkDeps }
>(`${CONTACTS_ACTION_PREFIX}/turnOnContactsSuiteSyncThunk`, async (_, { getState, extra }) => {
    const contactsDevice = getContactsDevice(getState());

    if (!contactsDevice.success) {
        return contactsDevice;
    }

    const deviceStaticSessionId = contactsDevice.payload.staticSessionId;
    const { turnOnSuiteSync, ensureWalletSuiteSyncOn } = extra.services.suiteSync;
    const turnedOn = await turnOnSuiteSync({ deviceStaticSessionId });

    if (!turnedOn.success) {
        return getContactsSuiteSyncResult(turnedOn.error);
    }

    if (selectSuiteSyncOwnerForDeviceStaticId(getState(), deviceStaticSessionId) !== null) {
        return ok();
    }

    const ensured = await ensureWalletSuiteSyncOn({ deviceStaticSessionId, isWriteMode: false });

    return ensured.success ? ok() : getContactsSuiteSyncResult(ensured.error);
});

type EnableContactsExperimentalFeaturesThunkState = DeviceRootState;

/**
 * Turns on the Trezor's experimental features, which its WARD messages need. The setting is the
 * Trezor's, for all its wallets, so the call names the device and no wallet, as Settings does.
 */
export const enableContactsExperimentalFeaturesThunk = createThunk<
    Result<void, ContactsError>,
    void,
    { state: EnableContactsExperimentalFeaturesThunkState }
>(`${CONTACTS_ACTION_PREFIX}/enableContactsExperimentalFeaturesThunk`, async (_, { getState }) => {
    const contactsDevice = getContactsDevice(getState());

    if (!contactsDevice.success) {
        return contactsDevice;
    }

    const response = await TrezorConnect.applySettings({
        device: { path: contactsDevice.payload.device.path },
        experimental_features: true,
    });

    return response.success ? ok() : err(getContactsErrorFromConnect(response.error));
});
