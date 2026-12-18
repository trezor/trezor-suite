import { type Dispatch, type UnknownAction } from '@reduxjs/toolkit';

import { type DesktopApiDep } from '@suite/desktop-app-api';
import {
    type AccountsRootState,
    type FormDraftRootState,
    type WalletSettingsRootState,
    formDraftActions,
    selectAccounts,
    selectBitcoinAmountUnit,
    selectDeepCopyOfFormDraft,
    selectFormDraftKeys,
} from '@suite-common/wallet-core';
import {
    convertAmountSubunitsToUnits,
    convertAmountUnitsToSubunits,
    getAccountDecimals,
    hasNetworkFeatures,
    parseFormDraftKey,
} from '@suite-common/wallet-utils';
import { PROTO } from '@trezor/connect';
import type { Output } from '@trezor/network-module-suite-common-types';
import { type WithServices } from '@trezor/redux-utils';

import { submitRequestForm as envSubmitRequestForm } from '#src/utils/suite/env';

type FormState = {
    cryptoInput?: string;
    outputs?: Output[];
};

type SubmitRequestFormThunkDeps = WithServices<DesktopApiDep<'getHttpReceiverAddress'>>;

export const submitRequestFormThunk =
    (form?: {
        formMethod: 'GET' | 'POST' | 'IFRAME';
        formAction: string;
        formTarget?: '_blank' | '_self';
        fields: {
            [key: string]: string;
        };
    }) =>
    (_dispatch: Dispatch, _getState: () => unknown, extra: SubmitRequestFormThunkDeps) => {
        if (form) {
            envSubmitRequestForm(
                extra.services,
                form.formMethod,
                form.formAction,
                form.formTarget || '_self',
                form.fields,
            );
        }
    };

export type ConvertDraftsThunkState = AccountsRootState &
    FormDraftRootState &
    WalletSettingsRootState;

export const convertDraftsThunk =
    () => (dispatch: Dispatch<UnknownAction>, getState: () => ConvertDraftsThunkState) => {
        const accounts = selectAccounts(getState());
        const formDraftKeys = selectFormDraftKeys(getState());
        const bitcoinAmountUnit = selectBitcoinAmountUnit(getState());

        formDraftKeys.forEach(formDraftKey => {
            const [_prefix, accountKey] = parseFormDraftKey(formDraftKey);
            const relatedAccount = accounts.find(({ key }) => key === accountKey);

            if (!relatedAccount || !hasNetworkFeatures(relatedAccount, 'amount-unit')) {
                return;
            }

            const draft = selectDeepCopyOfFormDraft(getState(), formDraftKey) as
                FormState | undefined;

            if (draft) {
                const areSatsSelected = bitcoinAmountUnit === PROTO.AmountUnit.SATOSHI;
                const conversion = areSatsSelected
                    ? convertAmountUnitsToSubunits
                    : convertAmountSubunitsToUnits;
                const decimals = getAccountDecimals(relatedAccount.symbol);

                if (draft.cryptoInput) {
                    draft.cryptoInput = conversion(draft.cryptoInput, decimals);
                }
                if (draft.outputs) {
                    draft.outputs.forEach(output => {
                        if (output.amount) {
                            output.amount = conversion(output.amount, decimals);
                        }
                    });
                }

                dispatch(
                    formDraftActions.storeDraft({
                        key: formDraftKey,
                        formDraft: draft,
                    }),
                );
            }
        });
    };
