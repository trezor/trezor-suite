import { type DeviceRootState, selectSelectedDevice } from '@suite-common/device';
import { createThunk } from '@suite-common/redux-utils';
import { BITCOIN_ONLY_SYMBOLS } from '@suite-common/suite-constants';
import { notificationsActions } from '@suite-common/toast-notifications';
import { BTC_LOCKTIME_SEQUENCE, BTC_RBF_SEQUENCE } from '@suite-common/wallet-constants';
import {
    type Account,
    AddressDisplayOptions,
    type FormState,
    type PrecomposedLevels,
    type PrecomposedTransaction,
    type PrecomposedTransactionFinal,
} from '@suite-common/wallet-types';
import {
    datetimeToLocktime,
    formatNetworkAmount,
    getBitcoinComposeOutputs,
    getUtxoOutpoint,
    hasNetworkFeatures,
    isRbfBumpFeeTransaction,
    restoreOrigOutputsOrder,
} from '@suite-common/wallet-utils';
import TrezorConnect, {
    type ComposeUtxo,
    DEFAULT_SORTING_STRATEGY,
    type FeeLevel,
    type Params,
    type SignTransaction,
    type SignedTransaction,
} from '@trezor/connect';
// eslint-disable-next-line @typescript-eslint/no-restricted-imports -- temporary diagnostic
import { __btcUnknownTxDebug__ } from '@trezor/connect/src/utils/pathUtils';
import { asCoinSymbol } from '@trezor/connect-common';
import { BigNumber, isArrayMember } from '@trezor/utils';

import { SEND_MODULE_PREFIX } from './sendFormConstants';
import {
    type ComposeFeeLevelsError,
    type ComposeTransactionThunkArguments,
    type ContactOutputAttestation,
    type SignTransactionError,
    type SignTransactionThunkArguments,
} from './sendFormTypes';
import {
    type WalletSettingsRootState,
    selectAddressDisplayType,
    selectAreSatsAmountUnit,
    selectBitcoinAmountUnit,
} from '../settings/walletSettingsReducer';
import { type TransactionsRootState } from '../transactions/transactionsReducerTypes';
import { selectTransactions } from '../transactions/transactionsSelectors';

type GetSequenceParams = { account: Account; formValues: FormState };

const getSequence = ({ account, formValues }: GetSequenceParams) => {
    if (hasNetworkFeatures(account, 'rbf')) {
        return BTC_RBF_SEQUENCE;
    }

    if (formValues.bitcoinLocktimeBlockHeight || formValues.bitcoinLocktimeDatetime) {
        return BTC_LOCKTIME_SEQUENCE;
    }

    return undefined; // Must be undefined for final (non-RBF) transaction with no locktime
};
type ComposeBitcoinTransactionFeeLevelsThunkState = DeviceRootState & WalletSettingsRootState;

export const composeBitcoinTransactionFeeLevelsThunk = createThunk<
    PrecomposedLevels,
    ComposeTransactionThunkArguments,
    {
        rejectValue: ComposeFeeLevelsError;
        state: ComposeBitcoinTransactionFeeLevelsThunkState;
    }
>(
    `${SEND_MODULE_PREFIX}/composeBitcoinTransactionFeeLevelsThunk`,
    async ({ formState, composeContext }, { dispatch, getState, rejectWithValue }) => {
        const { account, excludedUtxos, feeInfo, prison } = composeContext;

        const areSatsAmountUnit = selectAreSatsAmountUnit(getState());
        const device = selectSelectedDevice(getState());

        const isSatoshis =
            areSatsAmountUnit &&
            !device?.unavailableCapabilities?.amountUnit &&
            hasNetworkFeatures(account, 'amount-unit');

        if (!account.addresses || !account.utxo)
            return rejectWithValue({
                error: 'fee-levels-compose-failed',
                message: 'Account is missing addresses or utxos.',
            });

        const composeOutputs = getBitcoinComposeOutputs(formState, account.symbol, isSatoshis);
        if (composeOutputs.length < 1)
            return rejectWithValue({
                error: 'fee-levels-compose-failed',
                message: 'Unable to compose output.',
            });

        const predefinedLevels = feeInfo.levels.filter(l => l.label !== 'custom');
        // in case when selectedFee is set to 'custom' construct this FeeLevel from values
        if (formState.selectedFee === 'custom') {
            predefinedLevels.push({
                label: 'custom',
                feePerUnit: formState.feePerUnit,
                blocks: -1,
            });
        }

        const sequence = getSequence({ account, formValues: formState });

        // exclude unspendable utxos if coin control is not enabled
        // unspendable utxos are defined in `useSendForm` hook
        const utxo = formState.isCoinControlEnabled
            ? formState.selectedUtxos?.map(u => ({ ...u, required: true }))
            : account.utxo.filter((u: ComposeUtxo) => {
                  const outpoint = getUtxoOutpoint(u);

                  return u.required || (!excludedUtxos?.[outpoint] && !prison?.[outpoint]);
              });

        // certain change addresses might be temporary blocked by coinjoin process
        // exclude addresses which exists in "prison" dataset (see coinjoinReducer/selectRegisteredUtxosByAccountKey)
        const changeAddresses = prison
            ? account.addresses.change.filter(a => !prison[a.address])
            : account.addresses.change;

        const params: Parameters<typeof TrezorConnect.composeTransaction>[0] = {
            account: {
                path: account.path,
                addresses: {
                    ...account.addresses,
                    change: changeAddresses,
                },
                utxo,
            },
            feeLevels: predefinedLevels,
            baseFee: formState.baseFee,
            sequence,
            outputs: composeOutputs,
            sortingStrategy: formState.rbfParams !== undefined ? 'none' : DEFAULT_SORTING_STRATEGY,
            coin: asCoinSymbol(account.symbol),
        };

        const response = await TrezorConnect.composeTransaction(params);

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

        // wrap response into PrecomposedLevels object where key is a FeeLevel label
        const resultLevels: PrecomposedLevels = {};
        response.payload.forEach((tx, index) => {
            // @ts-expect-error: indexing with noUncheckedIndexedAccess
            const predefinedLevel: (typeof predefinedLevels)[number] = predefinedLevels[index];
            const feeLabel = predefinedLevel.label;
            resultLevels[feeLabel] = tx as PrecomposedTransaction;
        });

        const hasAtLeastOneValid = response.payload.find(r => r.type !== 'error');
        // there is no valid tx in predefinedLevels and there is no custom level
        if (!hasAtLeastOneValid && !resultLevels.custom) {
            const { minFee } = feeInfo;
            const lastIndex = predefinedLevels.length - 1;
            // @ts-expect-error: indexing with noUncheckedIndexedAccess
            const lastLevel: (typeof predefinedLevels)[number] = predefinedLevels[lastIndex];
            const lastKnownFee = lastLevel.feePerUnit;
            // define coefficient for maxFee
            // NOTE: DOGE has very large values of FeeLevels, up to several thousands sat/B, rangeGap should be greater in this case otherwise calculation takes too long
            // TODO: calculate rangeGap more precisely (percentage of range?)
            const range = new BigNumber(lastKnownFee).minus(minFee);
            const rangeGap = range.gt(1000) ? 1000 : 1;
            let maxFee = new BigNumber(lastKnownFee).minus(rangeGap);
            // generate custom levels in range from lastKnownFee minus customGap to feeInfo.minFee (coinInfo in @trezor/connect)
            const customLevels: FeeLevel[] = [];
            while (maxFee.gte(minFee)) {
                customLevels.push({
                    feePerUnit: maxFee.toString(),
                    label: 'custom',
                    blocks: -1,
                });
                maxFee = maxFee.minus(rangeGap);
            }

            // check if any custom level is possible
            const customLevelsResponse =
                customLevels.length > 0
                    ? await TrezorConnect.composeTransaction({
                          ...params,
                          feeLevels: customLevels,
                      })
                    : ({ success: false } as const);

            if (customLevelsResponse.success) {
                const customValid = customLevelsResponse.payload.findIndex(r => r.type !== 'error');
                if (customValid >= 0) {
                    resultLevels.custom = customLevelsResponse.payload[
                        customValid
                    ] as PrecomposedTransaction;
                }
            }
        }

        // format max (@trezor/connect sends it as satoshi)
        // format errorMessage and catch unexpected error (other than AMOUNT_IS_NOT_ENOUGH)
        Object.keys(resultLevels).forEach(key => {
            // @ts-expect-error: indexing with noUncheckedIndexedAccess
            const tx: (typeof resultLevels)[string] = resultLevels[key];

            if (tx.type !== 'error') {
                // round to
                tx.feePerByte = new BigNumber(tx.feePerByte).decimalPlaces(2).toString();
                if (typeof tx.max === 'string') {
                    tx.max = isSatoshis ? tx.max : formatNetworkAmount(tx.max, account.symbol);
                }
            } else if (['MISSING-UTXOS', 'NOT-ENOUGH-FUNDS'].includes(tx.error)) {
                const getErrorMessage = () => {
                    const isLowAnonymity =
                        account.accountType === 'coinjoin' &&
                        excludedUtxos &&
                        !!Object.values(excludedUtxos).filter(reason => reason === 'low-anonymity')
                            .length;

                    if (isLowAnonymity && !formState.isCoinControlEnabled) {
                        return 'TR_NOT_ENOUGH_ANONYMIZED_FUNDS_WARNING';
                    }

                    return formState.isCoinControlEnabled
                        ? 'TR_NOT_ENOUGH_SELECTED'
                        : 'AMOUNT_IS_NOT_ENOUGH';
                };

                tx.errorMessage = { id: getErrorMessage() };
            } else {
                // catch unexpected error
                dispatch(
                    notificationsActions.addToast({
                        type: 'sign-tx-error',
                        error: 'message' in tx ? tx.message : tx.error, // tx.error = 'COINSELECT' contains additional message
                    }),
                );
            }
        });

        return resultLevels;
    },
);

type AddContactAttestationsParams = {
    outputs: PrecomposedTransactionFinal['outputs'];
    contactOutputs: ContactOutputAttestation[];
};

// The Trezor takes contact fields on payment outputs only; it refuses them on change and OP_RETURN.
const addContactAttestations = ({ outputs, contactOutputs }: AddContactAttestationsParams) =>
    outputs.map(output => {
        if (output.address === undefined) {
            return output;
        }

        const contactOutput = contactOutputs.find(({ address }) => address === output.address);

        if (!contactOutput) {
            return output;
        }

        return {
            ...output,
            contact_pubkey: contactOutput.contactPubkey,
            contact_signature: contactOutput.contactSignature,
        };
    });

export type SignBitcoinSendFormTransactionThunkState = TransactionsRootState &
    WalletSettingsRootState;

export const signBitcoinSendFormTransactionThunk = createThunk<
    SignedTransaction,
    SignTransactionThunkArguments,
    {
        rejectValue: SignTransactionError;
        state: SignBitcoinSendFormTransactionThunkState;
    }
>(
    `${SEND_MODULE_PREFIX}/signBitcoinSendFormTransactionThunk`,
    async (
        {
            formState,
            precomposedTransaction,
            selectedAccount,
            device,
            paymentRequests,
            contactOutputs,
            getWarddSession,
        },
        { getState, rejectWithValue },
    ) => {
        const bitcoinAmountUnit = selectBitcoinAmountUnit(getState());
        const transactions = selectTransactions(getState());
        const addressDisplayType = selectAddressDisplayType(getState());

        // transactionInfo needs some additional changes:
        const signEnhancement: Partial<SignTransaction> = {};

        if (formState.bitcoinLocktimeBlockHeight) {
            signEnhancement.locktime = new BigNumber(
                formState.bitcoinLocktimeBlockHeight,
            ).toNumber();
        } else if (formState.bitcoinLocktimeDatetime) {
            signEnhancement.locktime = datetimeToLocktime(formState.bitcoinLocktimeDatetime);
        }

        if (formState.rbfParams?.type === 'bitcoin' && formState.rbfParams?.locktime) {
            signEnhancement.locktime = formState.rbfParams.locktime;
        }

        let refTxs;

        if (
            formState.rbfParams?.type === 'bitcoin' &&
            isRbfBumpFeeTransaction(precomposedTransaction) &&
            precomposedTransaction.useNativeRbf
        ) {
            const { txid, utxo, outputs } = formState.rbfParams;

            // normally taproot/coinjoin account doesn't require referenced transactions while signing
            // but in RBF case they are needed to obtain data of original transaction
            // passing them directly from tx history will prevent downloading them from the backend (in @trezor/connect)
            // this is essential step for coinjoin account to avoid leaking txid
            if (['coinjoin', 'taproot'].includes(selectedAccount.accountType)) {
                refTxs = (transactions[selectedAccount.key] || []).filter(tx => tx.txid === txid);
            }

            // override inputs and outputs of precomposed transaction
            // NOTE: RBF inputs/outputs required are to be in the same exact order as in original tx (covered by TrezorConnect.composeTransaction.sortStrategy='none param)
            // possible variations:
            // it's possible to add new utxo not related to the original tx at the end of the list
            // it's possible to add change-output if it not exists in original tx AND new utxo was added/used
            // it's possible to remove original change-output completely (give up all as a fee)
            // it's possible to decrease external output in favour of fee
            signEnhancement.inputs = precomposedTransaction.inputs.map((input, i) => {
                if (utxo[i]) {
                    return { ...input, orig_index: i, orig_hash: txid };
                }

                return input;
            });
            // NOTE: Rearranging of original outputs is not supported by the FW. Restoring original order.
            // edge-case: original tx have change-output on index 0 while new tx doesn't have change-output at all
            // or it's moved to the last position by @trezor/connect composeTransaction process.
            signEnhancement.outputs = restoreOrigOutputsOrder(
                precomposedTransaction.outputs,
                outputs,
                txid,
            );
        }

        if (
            hasNetworkFeatures(selectedAccount, 'amount-unit') &&
            !device.unavailableCapabilities?.amountUnit
        ) {
            signEnhancement.amountUnit = bitcoinAmountUnit;
        }

        if (selectedAccount.unlockPath) {
            signEnhancement.unlockPath = selectedAccount.unlockPath;
        }

        if (isArrayMember(selectedAccount.symbol, BITCOIN_ONLY_SYMBOLS)) {
            // nVersion, use 2 as it enables BIP68 + seems to be the most commonly used (= harder to fingerprint the Trezor)
            signEnhancement.version = 2;
        }

        __btcUnknownTxDebug__(
            'signBitcoin',
            (signEnhancement.inputs as { address_n?: number[] }[]) ?? precomposedTransaction.inputs,
            selectedAccount.addresses,
        );

        // Connect puts every output of a transaction with a payment request under that request,
        // and a replacement keeps the original outputs, so neither takes contact fields.
        const outputs =
            contactOutputs?.length && !paymentRequests?.length && !formState.rbfParams
                ? addContactAttestations({
                      outputs: precomposedTransaction.outputs,
                      contactOutputs,
                  })
                : precomposedTransaction.outputs;
        const isContactPayment = outputs.some(output => output.contact_signature !== undefined);
        // Without wardd the Trezor still verifies the attestations, but shows bare addresses.
        const wardd = isContactPayment ? await getWarddSession?.() : undefined;

        const signPayload: Params<SignTransaction> = {
            device: {
                path: device.path,
                instance: device.instance,
                state: device.state,
                useEmptyPassphrase: device.useEmptyPassphrase,
            },
            inputs: precomposedTransaction.inputs,
            outputs,
            account: {
                addresses: selectedAccount.addresses!,
                transactions: refTxs,
            },
            coin: asCoinSymbol(selectedAccount.symbol),
            chunkify: addressDisplayType === AddressDisplayOptions.CHUNKED,
            ...signEnhancement,
            paymentRequests,
            wardd,
        };

        const response = await TrezorConnect.signTransaction(signPayload);
        if (!response.success) {
            return rejectWithValue({
                error: 'sign-transaction-failed',
                errorCode: response.error.code,
                message: response.error.message,
            });
        }

        return response.payload;
    },
);
