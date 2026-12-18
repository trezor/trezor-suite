import { BITCOIN_ONLY_SYMBOLS } from '@suite-common/suite-constants';
import type { GetTrezorBlockchainDep } from '@trezor/blockchain-core';
import {
    type SignTransaction as ConnectSignTransaction,
    type GetTrezorConnectDep,
    type Params,
    type RawTransaction,
    asCoinSymbol,
    getPreviousTxids,
} from '@trezor/connect-common';
import type { BitcoinNetworkSymbol } from '@trezor/network-bitcoin-types';
import {
    type ContactOutputAttestation,
    type GetAccountTransactionsDep,
    type GetBitcoinAmountUnitDep,
    type GetConsensusBranchIdDep,
    type GetIsAddressChunkifiedDep,
    type PrecomposedTransactionFinal,
    type SignTransaction,
    connectErrorToSignError,
    toConnectDevice,
} from '@trezor/network-module-suite-common-types';
import { err, ok } from '@trezor/type-utils';
import { BigNumber, isArrayMember } from '@trezor/utils';

import { datetimeToLocktime } from './datetimeToLocktime';
import { restoreOrigOutputsOrder } from './restoreOrigOutputsOrder';
import { getNetworkConfig } from '../networkConfig';

export type BitcoinSignTransactionDeps = GetTrezorBlockchainDep<'getRawTransactions'> &
    GetTrezorConnectDep<'signTransaction'> &
    GetIsAddressChunkifiedDep &
    GetBitcoinAmountUnitDep &
    GetConsensusBranchIdDep &
    GetAccountTransactionsDep;

export type BitcoinSignTransaction = SignTransaction<BitcoinNetworkSymbol>;

type AddContactAttestationsParams = {
    outputs: PrecomposedTransactionFinal['outputs'];
    contactOutputs: ContactOutputAttestation[];
};

// The Trezor takes a contact on payment outputs only; it refuses them on change and OP_RETURN.
// It shows the contact's name when the attestation and the name's code both verify.
const addContactAttestations = ({ outputs, contactOutputs }: AddContactAttestationsParams) =>
    outputs.map(output => {
        if (output.address === undefined) {
            return output;
        }

        const contactOutput = contactOutputs.find(({ address }) => address === output.address);

        if (!contactOutput) {
            return output;
        }

        return { ...output, contact: contactOutput.contact };
    });

export const createBitcoinSignTransaction =
    (deps: BitcoinSignTransactionDeps): BitcoinSignTransaction =>
    async (
        symbol,
        {
            formState,
            precomposedTransaction,
            selectedAccount,
            device,
            paymentRequests,
            contactOutputs,
        },
    ) => {
        if ('unsignedTx' in precomposedTransaction) {
            return err({
                error: 'sign-transaction-failed',
                message: 'Invalid network type.',
            });
        }

        const signEnhancement: Partial<ConnectSignTransaction> = {};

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

        const coin = asCoinSymbol(symbol);
        const refTxids = getPreviousTxids(precomposedTransaction.inputs, coin);

        if (
            formState.rbfParams?.type === 'bitcoin' &&
            'rbfType' in precomposedTransaction &&
            precomposedTransaction.rbfType === 'bump-fee' &&
            precomposedTransaction.useNativeRbf
        ) {
            const { txid, utxo, outputs } = formState.rbfParams;

            refTxids.push(txid);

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

        let refTxs;
        if (refTxids.length) {
            const accountTransactions = deps.getAccountTransactions(selectedAccount);
            const localTxMap = Object.fromEntries(accountTransactions.map(tx => [tx.txid, tx.hex]));
            // NOTE: Apart from RBF case, tx hexes will never be in reducer, so almost all the ref transactions will be fetched anyway
            const missingTxs = refTxids.filter(txid => !localTxMap[txid]);
            const fetchedTxs =
                // Fetching would reveal coinjoin account transactions to the backend.
                selectedAccount.accountType !== 'coinjoin' && missingTxs.length
                    ? await deps
                          .getTrezorBlockchain()
                          .getRawTransactions({
                              coin: asCoinSymbol(symbol),
                              txs: missingTxs,
                          })
                          .then(response => (response.success ? response.payload : []))
                    : [];

            const fetchedTxMap = Object.fromEntries(fetchedTxs.map(tx => [tx.txid, tx.hex]));

            refTxs = refTxids
                .map(txid => ({ txid, hex: localTxMap[txid] || fetchedTxMap[txid] }))
                .filter((tx): tx is RawTransaction => !!tx.hex);
        }

        const networkConfig = getNetworkConfig(symbol);
        const accountFeatures =
            networkConfig.accountTypes[selectedAccount.accountType]?.features ??
            networkConfig.features;
        if (accountFeatures.includes('amount-unit')) {
            signEnhancement.amountUnit = deps.getBitcoinAmountUnit();
        }

        if (selectedAccount.unlockPath) {
            signEnhancement.unlockPath = selectedAccount.unlockPath;
        }

        // Of Suite's networks, only Zcash takes a branch ID; firmware rejects it for the others.
        if (symbol === 'zec') {
            signEnhancement.branchId = deps.getConsensusBranchId(selectedAccount.symbol);
        }

        if (isArrayMember(symbol, BITCOIN_ONLY_SYMBOLS)) {
            // nVersion, use 2 as it enables BIP68 + seems to be the most commonly used (= harder to fingerprint the Trezor)
            signEnhancement.version = 2;
        }

        // Connect puts every output of a transaction with a payment request under that request,
        // and a replacement keeps the original outputs, so neither takes contact fields.
        const outputs =
            contactOutputs?.length && !paymentRequests?.length && !formState.rbfParams
                ? addContactAttestations({
                      outputs: precomposedTransaction.outputs,
                      contactOutputs,
                  })
                : precomposedTransaction.outputs;

        const signPayload: Params<ConnectSignTransaction> = {
            device: toConnectDevice(device),
            inputs: precomposedTransaction.inputs,
            outputs,
            account: {
                addresses: selectedAccount.addresses,
                transactions: refTxs,
            },
            coin,
            chunkify: deps.getIsAddressChunkified(),
            ...signEnhancement,
            paymentRequests,
        };

        const response = await deps.getTrezorConnect().signTransaction(signPayload);
        if (!response.success) {
            return err(connectErrorToSignError(response.error));
        }

        return ok(response.payload);
    };
