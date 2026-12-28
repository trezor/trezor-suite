import { isAnyOf } from '@reduxjs/toolkit';

import { accountsActions, applyDeviceStatesThunk } from '@suite-common/wallet-core';
import { createMiddleware } from '@trezor/redux-utils';

import * as metadataLabelingActions from './metadataLabelingActions';
import * as metadataThunks from './metadataThunks';
import { selectIsLegacyLabelingVisible } from './selectIsLegacyLabelingVisible';

export const metadataMiddleware = createMiddleware((action, { dispatch, getState, next }) => {
    if (accountsActions.createAccount.match(action)) {
        action.payload.account = dispatch(
            metadataLabelingActions.setAccountMetadataKeyThunk(action.payload.account),
        );
    }

    if (
        isAnyOf(applyDeviceStatesThunk.fulfilled)(action) &&
        selectIsLegacyLabelingVisible(getState())
    ) {
        const staticSessionId = action.payload.device.state?.staticSessionId;

        if (staticSessionId !== undefined) {
            dispatch(metadataThunks.initNewDeviceStateMetadataThunk(staticSessionId));
        }
    }

    // pass action
    next(action);

    return action;
});
