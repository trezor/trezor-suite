import { useEffect } from 'react';
import { useSelector } from 'react-redux';

import { type RouterRootState, selectRouteName } from '@suite/router';
import { notificationsActions } from '@suite-common/toast-notifications';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import {
    type MultichainAccountsRootState,
    selectMultichainAccountById,
} from '../multichainAccounts/multichainAccountSelectors';
import { useNorthStarNavigation } from '../navigation/useNorthStarNavigation';
import { northStarActions, selectMoveInFlight } from '../state/northStarSlice';

const SEND_ROUTE_NAME = 'wallet-send';

/**
 * Ends a move where it was going. Once Suite's send flow has sent the transaction and left the
 * send form, the user is taken to the destination account and told what is on its way. Mounted
 * once in the layout; it renders nothing.
 */
export const MoveCompletionWatcher = () => {
    const move = useSelector(selectMoveInFlight);
    const routeName = useSelector((state: RouterRootState) => selectRouteName(state));
    const destinationName = useSelector((state: MultichainAccountsRootState) =>
        move === null ? undefined : selectMultichainAccountById(state, move.toAccountId)?.name,
    );
    const { dispatch } = useServices(injectDispatch);
    const { openAccount } = useNorthStarNavigation();

    // Suite's send flow goes to the sending account after a send. Waiting for it to leave the
    // send form keeps that step from landing on top of this one.
    const sent = move !== null && routeName !== SEND_ROUTE_NAME ? move.sent : null;
    const toAccountId = move?.toAccountId;

    useEffect(() => {
        if (sent === null || toAccountId === undefined) {
            return;
        }

        dispatch(northStarActions.setMoveInFlight(null));
        openAccount(toAccountId);

        if (destinationName !== undefined) {
            dispatch(
                notificationsActions.addToast({
                    type: 'plain-message',
                    translationKey: 'TR_NS_MOVE_SENT_TOAST',
                    values: { amount: sent.amount, symbol: sent.symbol, account: destinationName },
                }),
            );
        }
    }, [sent, toAccountId, destinationName, dispatch, openAccount]);

    return null;
};
