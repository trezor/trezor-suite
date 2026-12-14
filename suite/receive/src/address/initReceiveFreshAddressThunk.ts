import { type Dispatch } from '@reduxjs/toolkit';

import {
    type SelectLabeledUnusedAddressesState,
    selectLabeledUnusedAddresses,
} from '@suite/address';
import { getReceiveAddressForFlowEntry } from '@suite-common/address';
import {
    type ReceiveRootState,
    receiveActions,
    selectTouchedAddresses,
} from '@suite-common/receive';
import {
    type AccountsRootState,
    type TransactionsRootState,
    selectAccountByKey,
    selectIsAccountUtxoBased,
    selectPendingAccountAddresses,
} from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';

export type InitReceiveFreshAddressThunkState = AccountsRootState &
    TransactionsRootState &
    ReceiveRootState &
    SelectLabeledUnusedAddressesState;

type InitReceiveFreshAddressThunkParams = { accountKey: AccountKey };

export const initReceiveFreshAddressThunk =
    ({ accountKey }: InitReceiveFreshAddressThunkParams) =>
    (dispatch: Dispatch, getState: () => InitReceiveFreshAddressThunkState) => {
        const account = selectAccountByKey(getState(), accountKey);

        if (!account) {
            return;
        }

        dispatch(
            receiveActions.setCurrentFreshAddress({
                accountKey,
                currentFreshAddress: getReceiveAddressForFlowEntry({
                    account,
                    touchedAddresses: selectTouchedAddresses(getState(), accountKey),
                    labeledUnusedAddresses: selectLabeledUnusedAddresses(getState(), account),
                    pendingAddresses: selectPendingAccountAddresses(getState(), accountKey),
                    isAccountUtxoBased: selectIsAccountUtxoBased(getState(), accountKey),
                }),
            }),
        );
    };
