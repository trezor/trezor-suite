import {
    type ContactsRootState,
    selectContactsMessaging,
    selectContactsMessagingError,
} from '@suite-common/contacts';
import {
    type DeviceRootState,
    selectDeviceStaticSessionId,
    selectIsDeviceConnected,
    selectIsDeviceUnlocked,
    selectSelectedDevice,
} from '@suite-common/device';
import {
    selectIsSuiteSyncFeatureAvailable,
    selectSuiteSyncInteraction,
} from '@suite-common/suite-sync';
import { exhaustive } from '@trezor/type-utils';

// selectSuiteSyncInteraction also needs the message system's state, and this package does not
// depend on it (the pattern of suite-common/assets).
type ContactsSetupRootState = Parameters<typeof selectSuiteSyncInteraction>[0] & ContactsRootState;

export type ContactsSetupStepStatus = 'done' | 'todo' | 'waiting' | 'blocked';

export type ContactsSuiteSyncStepState =
    | 'done'
    | 'turn-on'
    | 'allow'
    | 'wallet-loading'
    | 'needs-device'
    | 'unavailable'
    | 'unsupported'
    | 'firmware-upgrade-needed';

export type ContactsExperimentalFeaturesStepState =
    'done' | 'turn-on' | 'needs-device' | 'unsupported';

export type ContactsMessagingKeyStepState =
    'published' | 'publish' | 'failed' | 'needs-device' | 'reading' | 'no-relay' | 'checking';

export type ContactsSetupSummary =
    'attention' | 'key-missing' | 'messaging-failed' | 'needs-device' | 'checking' | 'complete';

export const CONTACTS_SUITE_SYNC_STEP_STATUS: Record<
    ContactsSuiteSyncStepState,
    ContactsSetupStepStatus
> = {
    done: 'done',
    'turn-on': 'todo',
    allow: 'todo',
    'wallet-loading': 'waiting',
    'needs-device': 'waiting',
    unavailable: 'blocked',
    unsupported: 'blocked',
    // No button: a firmware update would replace the WARD firmware.
    'firmware-upgrade-needed': 'blocked',
};

export const CONTACTS_EXPERIMENTAL_FEATURES_STEP_STATUS: Record<
    ContactsExperimentalFeaturesStepState,
    ContactsSetupStepStatus
> = {
    done: 'done',
    'turn-on': 'todo',
    'needs-device': 'waiting',
    unsupported: 'blocked',
};

export const CONTACTS_MESSAGING_KEY_STEP_STATUS: Record<
    ContactsMessagingKeyStepState,
    ContactsSetupStepStatus
> = {
    published: 'done',
    publish: 'todo',
    failed: 'blocked',
    'needs-device': 'waiting',
    reading: 'waiting',
    'no-relay': 'waiting',
    checking: 'waiting',
};

/**
 * Whether the selected wallet can talk to its Trezor; the Trezor reports some settings only while
 * unlocked.
 */
export const selectIsContactsWalletReady = (state: DeviceRootState) =>
    selectDeviceStaticSessionId(state) !== null &&
    selectIsDeviceConnected(state) &&
    selectIsDeviceUnlocked(state);

// suiteSyncMiddleware asks for the keys itself once discovery has loaded the wallet, so offering
// "Allow" before that would race it.
const selectContactsSuiteSyncKeysStepState = (
    state: DeviceRootState,
): ContactsSuiteSyncStepState => {
    if (!selectIsContactsWalletReady(state)) {
        return 'needs-device';
    }

    return selectSelectedDevice(state)?.discovered === true ? 'allow' : 'wallet-loading';
};

/** Whether the selected wallet keeps its contacts in Suite Sync, and what is missing if not. */
export const selectContactsSuiteSyncStepState = (
    state: ContactsSetupRootState,
): ContactsSuiteSyncStepState => {
    const staticSessionId = selectDeviceStaticSessionId(state);

    if (staticSessionId === null) {
        return 'needs-device';
    }

    // The remote switch makes the interaction say that Suite Sync is off, and turning it on cannot
    // fix that.
    if (!selectIsSuiteSyncFeatureAvailable(state)) {
        return 'unavailable';
    }

    const interaction = selectSuiteSyncInteraction(state, staticSessionId);

    if (interaction === null) {
        return 'done';
    }

    switch (interaction) {
        case 'unsupported':
            return 'unsupported';
        case 'firmware-upgrade-needed':
            return 'firmware-upgrade-needed';
        case 'suite-sync-off':
            return selectIsContactsWalletReady(state) ? 'turn-on' : 'needs-device';
        case 'keys-needed':
            return selectContactsSuiteSyncKeysStepState(state);
        default:
            return exhaustive(interaction);
    }
};

/**
 * Whether the selected Trezor's experimental features are on. A remembered, disconnected Trezor
 * counts with its last known features.
 */
export const selectContactsExperimentalFeaturesStepState = (
    state: DeviceRootState,
): ContactsExperimentalFeaturesStepState => {
    const experimentalFeatures = selectSelectedDevice(state)?.features?.experimental_features;

    if (experimentalFeatures === true) {
        return 'done';
    }

    // A locked Trezor does not report the setting.
    if (!selectIsContactsWalletReady(state)) {
        return 'needs-device';
    }

    if (experimentalFeatures === false) {
        return 'turn-on';
    }

    // An unlocked Trezor that does not report it at all: T1B1, or firmware before 2.3.5.
    return 'unsupported';
};

/** Whether contacts find the selected wallet's messaging key on the relays. */
export const selectContactsMessagingKeyStepState = (
    state: ContactsRootState & DeviceRootState,
): ContactsMessagingKeyStepState => {
    const staticSessionId = selectDeviceStaticSessionId(state);
    const messaging = staticSessionId ? selectContactsMessaging(state, staticSessionId) : undefined;

    if (messaging?.isHotKeyAttested === true) {
        return 'published';
    }

    if (staticSessionId === null || !selectIsContactsWalletReady(state)) {
        return 'needs-device';
    }

    if (messaging === undefined) {
        return selectContactsMessagingError(state, staticSessionId) !== undefined
            ? 'failed'
            : 'reading';
    }

    if (messaging.isHotKeyAttested === false) {
        return 'publish';
    }

    // The inbox starts with no relay connected, so this cannot tell connecting from unreachable.
    if (messaging.connectedRelayCount === 0) {
        return 'no-relay';
    }

    return 'checking';
};

/**
 * Without Suite Sync or experimental features the contacts list cannot work, so the setup stays
 * open.
 */
export const selectIsContactsSetupAttentionNeeded = (state: ContactsSetupRootState) =>
    [
        CONTACTS_SUITE_SYNC_STEP_STATUS[selectContactsSuiteSyncStepState(state)],
        CONTACTS_EXPERIMENTAL_FEATURES_STEP_STATUS[
            selectContactsExperimentalFeaturesStepState(state)
        ],
    ].some(status => status === 'todo' || status === 'blocked');

/**
 * The contacts setup in one word, for its collapsed line. `key-missing` and `messaging-failed`
 * need a ready wallet whose Suite Sync and experimental features need nothing from the user, so
 * contacts can be added.
 */
export const selectContactsSetupSummary = (state: ContactsSetupRootState): ContactsSetupSummary => {
    if (selectIsContactsSetupAttentionNeeded(state)) {
        return 'attention';
    }

    const messagingKey = selectContactsMessagingKeyStepState(state);
    const isComplete =
        messagingKey === 'published' &&
        selectContactsSuiteSyncStepState(state) === 'done' &&
        selectContactsExperimentalFeaturesStepState(state) === 'done';

    if (isComplete) {
        return 'complete';
    }

    if (messagingKey === 'publish') {
        return 'key-missing';
    }

    if (messagingKey === 'failed') {
        return 'messaging-failed';
    }

    if (!selectIsContactsWalletReady(state)) {
        return 'needs-device';
    }

    return 'checking';
};
