import { useSelector } from 'react-redux';

import { selectDeviceStaticSessionId } from '@suite-common/device';
import {
    type NotificationEntry,
    type PlainMessageUndo,
    notificationsActions,
} from '@suite-common/toast-notifications';
import {
    DefinitionType,
    TokenManagementAction,
    tokenDefinitionsActions,
} from '@suite-common/token-definitions';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { selectEffectiveMultichainAccountPreferences } from '../multichainAccounts/multichainAccountPreferences';
import { updateMultichainAccountThunk } from '../multichainAccounts/multichainAccountThunks';
import { getMultichainAccountId } from '../multichainAccounts/multichainAccountUtils';

type UndoableNotification = Pick<NotificationEntry, 'id' | 'closed'> & {
    undo?: PlainMessageUndo;
};

/**
 * Takes back the change a toast confirms, then closes the toast. Returns nothing to call when the
 * toast has no undo, was already closed, or belongs to a wallet that is no longer on screen.
 */
export const usePlainMessageUndo = ({ id, closed, undo }: UndoableNotification) => {
    const deviceState = useSelector(selectDeviceStaticSessionId);
    const preferences = useSelector(selectEffectiveMultichainAccountPreferences);
    const { dispatch } = useServices(injectDispatch);

    if (undo === undefined || closed === true) {
        return undefined;
    }

    if (undo.kind === 'show-token') {
        return () => {
            dispatch(
                tokenDefinitionsActions.setTokenStatus({
                    symbol: undo.networkSymbol,
                    contractAddress: undo.contractAddress,
                    status: TokenManagementAction.SHOW,
                    type: DefinitionType.COIN,
                }),
            );
            dispatch(notificationsActions.close(id));
        };
    }

    if (deviceState === null) {
        return undefined;
    }

    const multichainAccountId = getMultichainAccountId(deviceState, undo.accountIndex);

    if (undo.kind === 'unarchive-multichain-account') {
        return () => {
            dispatch(
                updateMultichainAccountThunk({
                    id: multichainAccountId,
                    changes: { isArchived: false },
                }),
            );
            dispatch(notificationsActions.close(id));
        };
    }

    const hiddenNetworkSymbols = preferences[multichainAccountId]?.hiddenNetworkSymbols ?? [];

    return () => {
        dispatch(
            updateMultichainAccountThunk({
                id: multichainAccountId,
                changes: {
                    hiddenNetworkSymbols: hiddenNetworkSymbols.filter(
                        symbol => symbol !== undo.networkSymbol,
                    ),
                },
            }),
        );
        dispatch(notificationsActions.close(id));
    };
};
