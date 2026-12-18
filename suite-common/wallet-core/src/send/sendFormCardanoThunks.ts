import { notificationsActions } from '@suite-common/toast-notifications';
import {
    formatMaxOutputAmount,
    getUnusedChangeAddress,
    isTestnet,
    transformUserOutputs,
} from '@suite-common/wallet-utils';
import TrezorConnect from '@trezor/connect';
import { getAddressParameters } from '@trezor/network-cardano-suite-common';
import {
    type PrecomposedLevelsCardano,
    type PrecomposedTransactionCardano,
} from '@trezor/network-module-suite-common-types';
import { createThunk } from '@trezor/redux-utils';

import { SEND_MODULE_PREFIX } from './sendFormConstants';
import { type ComposeFeeLevelsError, type ComposeTransactionThunkArguments } from './sendFormTypes';
import {
    type BlockchainRootState,
    selectCardanoProtocolParameters,
} from '../blockchain/blockchainReducer';

type ComposeCardanoTransactionFeeLevelsThunkState = BlockchainRootState;

export const composeCardanoTransactionFeeLevelsThunk = createThunk<
    PrecomposedLevelsCardano,
    ComposeTransactionThunkArguments,
    { rejectValue: ComposeFeeLevelsError; state: ComposeCardanoTransactionFeeLevelsThunkState }
>(
    `${SEND_MODULE_PREFIX}/composeCardanoTransactionFeeLevelsThunk`,
    async ({ formState, composeContext }, { dispatch, getState, rejectWithValue }) => {
        const { account, feeInfo } = composeContext;
        const changeAddress = getUnusedChangeAddress(account.addresses?.change);
        if (!changeAddress || !account.utxo || !account.addresses)
            return rejectWithValue({
                error: 'fee-levels-compose-failed',
                message: 'Change address, utxos or addresses are missing.',
            });

        const predefinedLevels = feeInfo.levels.filter(l => l.label !== 'custom');
        if (formState.selectedFee === 'custom') {
            predefinedLevels.push({
                label: 'custom',
                feePerUnit: formState.feePerUnit,
                blocks: -1,
            });
        }

        const outputs = transformUserOutputs(
            formState.outputs,
            account.tokens,
            account.symbol,
            formState.setMaxOutputId,
        );

        const addressParameters = getAddressParameters(account, changeAddress.path);
        const protocolParameters = selectCardanoProtocolParameters(getState(), account.symbol);

        const response = await TrezorConnect.cardanoComposeTransaction({
            feeLevels: predefinedLevels,
            outputs,
            account: {
                descriptor: account.descriptor,
                utxo: account.utxo,
            },
            changeAddress,
            addressParameters,
            testnet: isTestnet(account.symbol),
            protocolParameters,
        });

        if (!response.success) {
            if (response.error.code !== 'Method_InvalidParameter') {
                dispatch(
                    notificationsActions.addToast({
                        type: 'sign-tx-error',
                        error: response.error.message,
                    }),
                );
            }

            return rejectWithValue({
                error: 'fee-levels-compose-failed',
                message: response.error.message,
            });
        }

        const resultLevels: PrecomposedLevelsCardano = {};
        response.payload.forEach((t, index) => {
            const tx: PrecomposedTransactionCardano = t;
            switch (tx.type) {
                case 'final':
                    // convert from lovelace units to ADA
                    tx.max = formatMaxOutputAmount(
                        tx.max,
                        outputs.find(o => o.setMax),
                        account,
                    );
                    break;
                case 'nonfinal':
                    // convert lovelace to ADA (for ADA outputs only)
                    tx.max = formatMaxOutputAmount(
                        tx.max,
                        outputs.find(o => o.setMax && o.assets.length === 0),
                        account,
                    );
                    break;
                case 'error':
                    switch (tx.error) {
                        case 'UTXO_BALANCE_INSUFFICIENT':
                            tx.errorMessage = { id: 'AMOUNT_IS_NOT_ENOUGH' };
                            break;
                        case 'UTXO_VALUE_TOO_SMALL':
                            tx.errorMessage = { id: 'AMOUNT_IS_TOO_LOW' };
                            break;
                        default:
                            dispatch(
                                notificationsActions.addToast({
                                    type: 'sign-tx-error',
                                    error: tx.error,
                                }),
                            );
                            break;
                    }
                    break;
                // no default
            }

            // @ts-expect-error: indexing with noUncheckedIndexedAccess
            const predefinedLevel: (typeof predefinedLevels)[number] = predefinedLevels[index];
            const feeLabel = predefinedLevel.label;
            resultLevels[feeLabel] = tx;
        });

        return resultLevels;
    },
);
