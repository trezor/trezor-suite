import { type Discovery, type DiscoveryStatus } from '@suite-common/wallet-types';
import { type DeviceUniquePath } from '@trezor/connect';
import { createReducerWithExtraDeps } from '@trezor/redux-utils';

import { discoveryActions } from './discoveryActions';
import { deleteDiscoveryMatcher, updateDiscoveryMatcher } from './discoveryStateThunks';

export const discoveryInitialState: Discovery = {};

const update = (draft: Discovery, payload: { status: DiscoveryStatus; path: DeviceUniquePath }) => {
    const { path } = payload;
    if (!draft[path]) {
        return;
    }

    const currentStatus: (typeof draft)[DeviceUniquePath] = draft[path];
    const hasLoadedAnyNonEmptyAccount =
        currentStatus.hasLoadedAnyNonEmptyAccount || payload.status.hasLoadedAnyNonEmptyAccount;

    const statusChanged = payload.status.status && currentStatus.status !== payload.status.status;

    draft[payload.path] = {
        ...currentStatus,
        ...payload.status,
        hasLoadedAnyNonEmptyAccount,
        ...{
            passphraseSubmitted:
                payload.status.passphraseSubmitted ?? currentStatus.passphraseSubmitted,
        },
        // NOTE: these describe one passphrase prompt, so when status is changed, make them undefined
        // eg. submitting "first" passphrase and then confirming the passphrase, then we want submitted false again
        ...(statusChanged
            ? { passphraseSubmitted: undefined, passphraseRequestId: undefined }
            : {}),
    };
};

export const prepareDiscoveryReducer = createReducerWithExtraDeps(
    discoveryInitialState,
    (builder, _extra) => {
        builder.addCase(discoveryActions.startDiscovery, (state, { payload }) => {
            state[payload.path] = {
                status: 'starting',
                trigger: payload.trigger,
                isAddingHiddenWallet: payload.isAddingHiddenWallet,
                isAddingExistingWallet: payload.isAddingExistingWallet,
                useScopedCallIds: payload.useScopedCallIds,
                startTimestamp: Date.now(),
            };
        });
        builder.addMatcher(updateDiscoveryMatcher.match, (state, { payload }) => {
            update(state, payload);
        });

        builder.addMatcher(deleteDiscoveryMatcher.match, (state, { payload }) => {
            delete state[payload.path];
        });
    },
);
