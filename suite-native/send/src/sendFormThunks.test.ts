import { type UnknownAction } from '@reduxjs/toolkit';

import { createTestCompositionRoot } from '@suite-common/test-utils';
import { sendFormActions, setBitcoinAmountUnits } from '@suite-common/wallet-core';
import { type FormState } from '@suite-common/wallet-types';
import { mockAccountKey, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { getSendFormDraftKey } from '@suite-common/wallet-utils';
import { PROTO } from '@trezor/connect';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    type SetBitcoinAmountUnitsNativeThunkState,
    type UpdateSelectedFeeLevelThunkState,
    setBitcoinAmountUnitsNativeThunk,
    updateSelectedFeeLevelThunk,
} from './sendFormThunks';

it.each([true, false])(
    'stores provided EIP-1559 fields and preserves omitted fields (provided=%s)',
    async provided => {
        const accountKey = mockAccountKey({ symbol: asNetworkSymbol('eth') });
        const key = getSendFormDraftKey(accountKey);
        const formState = {
            outputs: [],
            selectedFee: 'normal',
            feePerUnit: '10',
            feeLimit: '21000',
            maxFeePerGas: '20',
            maxPriorityFeePerGas: '2',
            options: [],
            selectedUtxos: [],
            isCoinControlEnabled: false,
            hasCoinControlBeenOpened: false,
        } as FormState;
        const preloadedState: UpdateSelectedFeeLevelThunkState = {
            wallet: { send: { drafts: { [key]: formState } } },
        };
        const reducer = (state = preloadedState, action: UnknownAction) =>
            sendFormActions.storeDraft.match(action)
                ? {
                      wallet: {
                          send: {
                              drafts: {
                                  [getSendFormDraftKey(
                                      action.payload.accountKey,
                                      action.payload.tokenContract,
                                  )]: action.payload.formState,
                              },
                          },
                      },
                  }
                : state;
        const { store } = createTestCompositionRoot<void, UpdateSelectedFeeLevelThunkState>({
            preloadedState,
            reducer,
        }).services;
        await store.dispatch(
            updateSelectedFeeLevelThunk({
                accountKey,
                feeLevelLabel: 'custom',
                feePerUnit: '15',
                feeLimit: '30000',
                ...(provided ? { maxFeePerGas: '30', maxPriorityFeePerGas: '3' } : {}),
            }),
        );
        expect(store.getState().wallet.send.drafts[key]).toEqual(
            expect.objectContaining({
                selectedFee: 'custom',
                feePerUnit: '15',
                feeLimit: '30000',
                maxFeePerGas: provided ? '30' : '20',
                maxPriorityFeePerGas: provided ? '3' : '2',
            }),
        );
    },
);

describe('switching the Bitcoin amount unit', () => {
    type State = SetBitcoinAmountUnitsNativeThunkState & {
        wallet: { settings: { bitcoinAmountUnit: PROTO.AmountUnit } };
    };

    const bitcoinAccount = mockWalletAccount({ symbol: asNetworkSymbol('btc') });
    const ethereumAccount = mockWalletAccount({ symbol: asNetworkSymbol('eth') });
    const draft = { outputs: [{ amount: '1' }] } as FormState;

    it('drops the Bitcoin send drafts, typed in the old unit, and keeps the others', async () => {
        const preloadedState: State = {
            wallet: {
                accounts: [bitcoinAccount, ethereumAccount],
                send: {
                    drafts: {
                        [getSendFormDraftKey(bitcoinAccount.key)]: draft,
                        [getSendFormDraftKey(ethereumAccount.key)]: draft,
                    },
                },
                settings: { bitcoinAmountUnit: PROTO.AmountUnit.BITCOIN },
            },
        };
        const reducer = (state = preloadedState, action: UnknownAction): State => {
            if (setBitcoinAmountUnits.match(action)) {
                return {
                    wallet: { ...state.wallet, settings: { bitcoinAmountUnit: action.payload } },
                };
            }
            if (sendFormActions.removeDraft.match(action)) {
                const removedKey = getSendFormDraftKey(
                    action.payload.accountKey,
                    action.payload.tokenContract,
                );
                const drafts = Object.fromEntries(
                    Object.entries(state.wallet.send.drafts).filter(([key]) => key !== removedKey),
                );

                return { wallet: { ...state.wallet, send: { drafts } } };
            }

            return state;
        };
        const { store } = createTestCompositionRoot<void, State>({
            preloadedState,
            reducer,
        }).services;

        await store.dispatch(setBitcoinAmountUnitsNativeThunk(PROTO.AmountUnit.SATOSHI));

        const { settings, send } = store.getState().wallet;

        expect(settings.bitcoinAmountUnit).toBe(PROTO.AmountUnit.SATOSHI);
        expect(Object.keys(send.drafts)).toEqual([getSendFormDraftKey(ethereumAccount.key)]);
    });
});
