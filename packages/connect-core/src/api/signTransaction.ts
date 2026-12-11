// origin: https://github.com/trezor/connect/blob/develop/src/js/core/methods/SignTransaction.js

import {
    type AccountAddresses,
    type BitcoinNetworkInfo,
    type PROTO,
    type PermissionRequest,
    type RefTransaction,
    type TransactionOptions,
    getOriginalTxids,
    getPreviousTxids,
} from '@trezor/connect-common';
import { ERRORS } from '@trezor/connect-common/src/constants';
import { TypedError } from '@trezor/connect-common/src/constants/errors';
import { WarddSession } from '@trezor/connect-common/src/types/api/ward/warddSession';
import { Assert } from '@trezor/schema-utils';
import { BigNumber } from '@trezor/utils/src/bigNumber';
import { promiseAllSequence } from '@trezor/utils/src/promiseAllSequence';

import {
    applyZcashSignTxDefaultsIfZcash,
    assertRefTransactions,
    createPendingTransaction,
    deriveOutputScript,
    signTx,
    transformRawTransactions,
    validateTrezorInputs,
    validateTrezorOutputs,
    verifyTx,
} from './bitcoin';
import type { MethodMessage } from '../core/AbstractMethod';
import { AbstractMethod } from '../core/AbstractMethod';
import { getBitcoinNetworkOrThrow } from '../data/coinInfo';
import { getLabel } from '../utils/pathUtils';
import { PAYMENT_REQUEST_AMOUNT_BYTES, encodePaymentRequestAmount } from '../utils/paymentRequest';
import { getTransactionVbytes } from './bitcoin/transactionBytes';
import { validateParams } from './common/paramsValidator';
import { SIGNING_SYNC_MESSAGES } from '../ward/relayDevice';
import { withWarddSession } from '../ward/warddSession';

// Contact outputs ask the device to look the contact up in WARD; any other signing leaves wardd
// alone, so it does not take one of the device's WARD sessions.
const hasContactOutputs = (outputs: PROTO.TxOutputType[]) =>
    outputs.some(output => output.contact_pubkey !== undefined);

type Params = {
    inputs: PROTO.TxInputType[];
    outputs: PROTO.TxOutputType[];
    paymentRequests: PROTO.PaymentRequest[];
    refTxs?: RefTransaction[];
    addresses?: AccountAddresses;
    options: TransactionOptions;
    coinInfo: BitcoinNetworkInfo;
    push: boolean;
    unlockPath?: PROTO.UnlockPath;
    wardd?: WarddSession;
};

export default class SignTransaction extends AbstractMethod<'signTransaction', Params> {
    constructor(message: MethodMessage<'signTransaction'>) {
        const { payload } = message;

        // validate incoming parameters
        validateParams(payload, [
            { name: 'coin', type: 'string', required: true },
            { name: 'inputs', type: 'array', required: true },
            { name: 'outputs', type: 'array', required: true },
            { name: 'paymentRequests', type: 'array', allowEmpty: true },
            { name: 'coinjoinRequest', type: 'object' },
            { name: 'refTxs', type: 'array', allowEmpty: true },
            { name: 'account', type: 'object' },
            { name: 'locktime', type: 'number' },
            { name: 'timestamp', type: 'number' },
            { name: 'version', type: 'number' },
            { name: 'expiry', type: 'number' },
            { name: 'overwintered', type: 'boolean' },
            { name: 'versionGroupId', type: 'number' },
            { name: 'branchId', type: 'number' },
            { name: 'push', type: 'boolean' },
            { name: 'preauthorized', type: 'boolean' },
            { name: 'amountUnit', type: ['number', 'string'] },
            { name: 'unlockPath', type: 'object' },
            { name: 'serialize', type: 'boolean' },
            { name: 'chunkify', type: 'boolean' },
            { name: 'wardd', type: 'object' },
        ]);

        if (payload.wardd) {
            Assert(WarddSession, payload.wardd);
        }

        if (payload.account) {
            validateParams(payload.account, [
                { name: 'addresses', type: 'object' },
                { name: 'transactions', type: 'array', allowEmpty: true },
            ]);

            payload.account.transactions?.forEach(tx =>
                validateParams(tx, [
                    { name: 'txid', type: 'string', required: true },
                    { name: 'hex', type: 'string', required: true },
                ]),
            );
        }

        if (payload.unlockPath) {
            validateParams(payload.unlockPath, [
                { name: 'address_n', required: true, type: 'array' },
                { name: 'mac', required: true, type: 'string' },
            ]);
        }

        const coinInfo = getBitcoinNetworkOrThrow(payload.coin);

        const inputs = validateTrezorInputs(payload.inputs, coinInfo);
        const outputs = validateTrezorOutputs(payload.outputs, coinInfo);

        /**
         * Used to sign the transaction according to SLIP-24.
         * The `payment_req_index` is the index of the PaymentRequest containing this output.
         * Currently, `paymentRequests` are used only for trading, and there is a maximum of one PaymentRequests per transaction, therefore payment_req_index = 0.
         */
        if (payload.paymentRequests && payload.paymentRequests.length > 0) {
            outputs.forEach(output => {
                output.payment_req_index = 0;
            });
        }

        const prevTxids = getPreviousTxids(inputs, payload.coin, { version: payload.version });
        const origTxids = getOriginalTxids(inputs, outputs);

        let refTxs: RefTransaction[] | undefined;

        if (payload.refTxs?.length) {
            if (payload.account?.transactions) {
                console.warn(
                    'two sources of referential transactions were passed. payload.refTxs have precedence',
                );
            }
            assertRefTransactions({ transactions: payload.refTxs, origTxids });

            refTxs = payload.refTxs;
        } else if (payload.account?.transactions?.length) {
            refTxs = transformRawTransactions({
                transactions: payload.account.transactions,
                inputs,
                origTxids,
                coinInfo,
                addresses: payload.account?.addresses,
            });
        } else if (!payload.__info) {
            // Because of this, ref tx validation is relaxed for __info calls from popup
            refTxs = [];
        }

        if (refTxs) {
            const missing = prevTxids
                .concat(origTxids)
                .find(hash => !refTxs.some(tx => tx.hash === hash));
            if (missing) {
                throw TypedError('Method_InvalidParameter', `refTx: ${missing} not provided`);
            }
        }

        const outputsWithAmount = outputs.filter(
            output =>
                typeof output.amount === 'string' &&
                !Object.prototype.hasOwnProperty.call(output, 'op_return_data'),
        );
        if (outputsWithAmount.length > 0) {
            const total: BigNumber = outputsWithAmount.reduce(
                (bn, output) => bn.plus(typeof output.amount === 'string' ? output.amount : '0'),
                new BigNumber(0),
            );
            if (total.lt(coinInfo.dustLimit)) {
                throw ERRORS.TypedError(
                    'Method_InvalidParameter',
                    'Total amount is below dust limit.',
                );
            }
        }
        const paymentRequests =
            payload.paymentRequests?.map(p =>
                encodePaymentRequestAmount(p, PAYMENT_REQUEST_AMOUNT_BYTES.DEFAULT),
            ) ?? [];

        const params = {
            inputs,
            outputs,
            paymentRequests,
            refTxs,
            addresses: payload.account ? payload.account.addresses : undefined,
            options: applyZcashSignTxDefaultsIfZcash(
                {
                    lock_time: payload.locktime,
                    timestamp: payload.timestamp,
                    version: payload.version,
                    expiry: payload.expiry,
                    overwintered: payload.overwintered,
                    version_group_id: payload.versionGroupId,
                    branch_id: payload.branchId,
                    amount_unit: payload.amountUnit,
                    serialize: payload.serialize,
                    coinjoin_request: payload.coinjoinRequest,
                    chunkify: typeof payload.chunkify === 'boolean' ? payload.chunkify : false,
                },
                coinInfo,
            ),
            coinInfo,
            push: typeof payload.push === 'boolean' ? payload.push : false,
            unlockPath: payload.unlockPath,
            wardd: payload.wardd,
        };

        super(message, params);

        this.requiredFirmwareCoins = [coinInfo];
        this.preauthorized = payload.preauthorized;
    }

    get requiredPermissions(): PermissionRequest[] {
        const permissions: PermissionRequest[] = [this.coinPerm('sign', this.params.coinInfo)];
        if (this.params.push) {
            permissions.push(this.coinPerm('push_tx', this.params.coinInfo));
        }
        // Preauthorized signing runs under the coinjoin authorization of the device session, so it
        // shares the internal tier of authorizeCoinjoin, which creates that authorization.
        if (this.preauthorized) {
            permissions.push(this.coinPerm('internal', this.params.coinInfo));
        }
        // A wardd session syncs the device's WARD, which is `management` as the rest of WARD.
        // Fetching the Evolu node for wardd is what `evoluGetNode` asks `read_xpub` for.
        if (this.params.wardd && hasContactOutputs(this.params.outputs)) {
            permissions.push({ permission: 'management' });
            if (this.params.wardd.proof_of_delegated_identity) {
                permissions.push({ permission: 'read_xpub' });
            }
        }

        return permissions;
    }

    get info() {
        return getLabel('Sign #NETWORK transaction', this.params.coinInfo);
    }

    payloadToPrecomposed() {
        try {
            const { inputs, outputs, coinInfo, refTxs } = this.params;
            const inputsTotal: BigNumber = inputs.reduce((bn, input) => {
                if (typeof input.amount === 'string') {
                    return bn.plus(input.amount);
                } else {
                    if (!refTxs) {
                        throw ERRORS.TypedError(
                            'Runtime',
                            'refTxs are required for precomposed transaction info when input amount is not provided',
                        );
                    }
                    const refTx = refTxs.find(tx => tx.hash === input.prev_hash);
                    const refOutput =
                        refTx?.outputs?.[input.prev_index] ??
                        refTx?.bin_outputs?.[input.prev_index];
                    if (refOutput) return bn.plus(refOutput.amount);
                }

                return bn;
            }, new BigNumber(0));
            const outputsTotal: BigNumber = outputs.reduce(
                (bn, output) => bn.plus(typeof output.amount === 'string' ? output.amount : '0'),
                new BigNumber(0),
            );
            // Outputs given by `address_n` return to the signing wallet as change, so they are not spent.
            const changeTotal: BigNumber = outputs.reduce(
                (bn, output) =>
                    output.address_n && typeof output.amount === 'string'
                        ? bn.plus(output.amount)
                        : bn,
                new BigNumber(0),
            );
            const bytes = getTransactionVbytes(inputs, outputs, coinInfo);
            if (!bytes) throw ERRORS.TypedError('Runtime', 'Transaction bytes not calculated');
            const fee = inputsTotal.minus(outputsTotal);
            if (fee.lte(0)) {
                throw ERRORS.TypedError('Runtime', 'Computed fee is non-positive');
            }
            const feePerByte = fee.dividedBy(bytes);

            const result = {
                type: 'final' as const,
                inputs,
                outputs,
                outputsPermutation: Array.from({ length: outputs.length }, (_, i) => i),
                totalSpent: inputsTotal.minus(changeTotal).toString(),
                fee: fee.toString(),
                feePerByte: feePerByte.toString(),
                bytes,
            };

            return Promise.resolve(result);
        } catch (e) {
            // Don't throw errors from this method
            console.error('Error in payloadToPrecomposed', e);

            return Promise.resolve(undefined);
        }
    }

    async run() {
        if (this.params.push) {
            throw ERRORS.TypedError(
                'Method_InvalidParameter',
                'push is deprecated, broadcast the signed transaction using pushTransaction',
            );
        }

        const device = this.getDevice();
        const { params } = this;
        const { inputs, outputs, coinInfo, refTxs = [] } = params;

        let outputScripts: Awaited<ReturnType<typeof deriveOutputScript>>[] = [];
        if (params.options.serialize !== false) {
            const getHDNode = (address_n: number[]) =>
                device
                    .getCommands()
                    .getHDNode({ address_n }, { coinInfo, unlockPath: params.unlockPath });

            outputScripts = await promiseAllSequence(
                outputs.map(
                    output => () => deriveOutputScript(getHDNode, output, coinInfo.network),
                ),
            );
        }

        const sign = async () => {
            if (this.preauthorized) {
                await device.getCommands().preauthorize(true);
            } else if (params.unlockPath) {
                await device.getCommands().unlockPath(params.unlockPath);
            }

            device.startPiggybackAck();
            const signed = await signTx({
                ...params,
                refTxs,
                typedCall: device.getCommands().typedCall,
            });
            await device.stopPiggybackAck();

            return signed;
        };

        // The sync runs before preauthorize/unlockPath, because the firmware chains those straight
        // into SignTx. With contact outputs the device's pulls are always answered, from wardd or
        // with the empty ack, so a missing wardd never ends the signing.
        const response = hasContactOutputs(outputs)
            ? await withWarddSession(
                  device.getCommands(),
                  { wardd: params.wardd, failOpen: true, syncAllow: SIGNING_SYNC_MESSAGES },
                  sign,
              )
            : await sign();

        // return only signatures, using option `serialize: false`
        if (!response.serializedTx) {
            return response;
        }

        const bitcoinTx = verifyTx(response.serializedTx, {
            inputs,
            outputs,
            outputScripts,
            network: coinInfo.network,
        });
        if (bitcoinTx.hasWitnesses()) {
            response.witnesses = bitcoinTx.ins.map((_, i) =>
                bitcoinTx?.getWitness(i)?.toString('hex'),
            );
        }

        if (bitcoinTx && params.addresses) {
            response.signedTransaction = createPendingTransaction(bitcoinTx, {
                addresses: params.addresses,
                inputs,
                outputs,
            });
        }

        return { ...response, txid: bitcoinTx.getId() };
    }
}
