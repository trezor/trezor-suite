import {
    type ActionCreatorWithPayload,
    type ActionCreatorWithoutPayload,
    type UnknownAction,
} from '@reduxjs/toolkit';

import { type UserContextPayload } from '@suite-common/suite-types';
import { createMiddlewareWithExtraDeps } from '@trezor/redux-utils';

import { walletConnectActions } from './walletConnectActions';

export type WalletConnectMiddlewareDeps = {
    actions: {
        onModalCancel: ActionCreatorWithoutPayload;
        openModal: ActionCreatorWithPayload<UserContextPayload>;
    };
};

type WalletConnectMiddlewareState = void;

export const prepareWalletConnectMiddleware = createMiddlewareWithExtraDeps<
    WalletConnectMiddlewareDeps,
    UnknownAction,
    WalletConnectMiddlewareState
>(async (action, { dispatch, next, extra }) => {
    await next(action);

    if (walletConnectActions.createSessionProposal.match(action)) {
        dispatch(
            extra.actions.openModal({
                type: 'walletconnect-proposal',
                eventId: action.payload.eventId,
            }),
        );
    }
    if (walletConnectActions.clearSessionProposal.match(action)) {
        dispatch(extra.actions.onModalCancel());
    }

    return action;
});
