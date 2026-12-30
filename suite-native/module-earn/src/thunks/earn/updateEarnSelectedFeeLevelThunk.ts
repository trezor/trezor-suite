import {
    type FormDraftRootState,
    formDraftActions,
    selectDeepCopyOfFormDraft,
} from '@suite-common/wallet-core';
import {
    type NativeSendRootState,
    type UpdateSelectedFeeLevelThunkParams,
    selectFeeLevels,
} from '@suite-native/transaction-management';
import { isFinalPrecomposedTransaction } from '@trezor/network-module-suite-common-types';
import { createThunk } from '@trezor/redux-utils';

import { EARN_MODULE_PREFIX } from '../../constants';

export type UpdateEarnSelectedFeeLevelThunkState = FormDraftRootState & NativeSendRootState;

export const updateEarnSelectedFeeLevelThunk = createThunk<
    void,
    UpdateSelectedFeeLevelThunkParams,
    { state: UpdateEarnSelectedFeeLevelThunkState }
>(
    `${EARN_MODULE_PREFIX}/updateSelectedFeeLevelThunk`,
    ({ feeLevelLabel, formDraftKey }, { dispatch, getState }) => {
        if (!formDraftKey) return;

        const formDraft = selectDeepCopyOfFormDraft(getState(), formDraftKey);
        const preview = selectFeeLevels(getState())[feeLevelLabel];

        if (!formDraft || !isFinalPrecomposedTransaction(preview)) return;

        dispatch(
            formDraftActions.storeDraft({
                key: formDraftKey,
                formDraft: {
                    ...formDraft,
                    selectedFee: feeLevelLabel,
                    feePerUnit: preview.feePerByte,
                    feeLimit: preview.feeLimit ?? '',
                    maxFeePerGas: preview.maxFeePerGas,
                    maxPriorityFeePerGas: preview.maxPriorityFeePerGas,
                },
            }),
        );
    },
);
