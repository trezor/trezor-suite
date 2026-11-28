// origin: https://github.com/trezor/connect/blob/develop/src/js/core/methods/SignTransaction.js

import type {
    AccountAddresses,
    BitcoinNetworkInfo,
    PROTO,
    PermissionRequest,
    RefTransaction,
    TransactionOptions,
} from '@trezor/connect-common';
import { ERRORS } from '@trezor/connect-common/src/constants';
import { WarddSession } from '@trezor/connect-common/src/types/api/ward/warddSession';
import { Assert } from '@trezor/schema-utils';
import { BigNumber } from '@trezor/utils/src/bigNumber';
import { promiseAllSequence } from '@trezor/utils/src/promiseAllSequence';

import {
    createPendingTransaction,
    deriveOutputScript,
    enhanceSignTx,
    getOrigTransactions,
    getReferencedTransactions,
    parseTransactionHexes,
    requireReferencedTransactions,
    signTx,
    signTxLegacy,
    transformOrigTransactions,
    transformReferencedTransactions,
    validateReferencedTransactions,
    validateTrezorInputs,
    validateTrezorOutputs,
    verifyTx,
} from './bitcoin';
import type { Blockchain } from '../backend/BlockchainLink';
import { assertBackendSupported, initBlockchain } from '../backend/BlockchainLink';
import type { MethodContext, MethodMessage } from '../core/AbstractMethod';
import { AbstractMethod } from '../core/AbstractMethod';
import { getBitcoinNetwork } from '../data/coinInfo';
import type { TypedCall } from '../device/DeviceCommands';
import { getLabel } from '../utils/pathUtils';
import { PAYMENT_REQUEST_AMOUNT_BYTES, encodePaymentRequestAmount } from '../utils/paymentRequest';
import { getTransactionVbytes } from './bitcoin/transactionBytes';
import { validateParams } from './common/paramsValidator';
import { SIGNING_SYNC_MESSAGES } from '../ward/relayAllowlist';
import { withWarddSession } from '../ward/warddSession';

// Contact outputs ask the device to look the contact up in WARD; any other signing leaves wardd
// alone, so it does not take one of the device's WARD sessions.
const hasContactOutputs = (outputs: PROTO.TxOutputType[]) =>
    outputs.some(output => output.contact_pubkey !== undefined);

type Params = {
    inputs: PROTO.TxInputType[];
    outputs: PROTO.TxOutputType[];
    paymentRequests: PROTO.PaymentRequest[];
    coinjoinRequest?: PROTO.CoinJoinRequest;
    refTxs?: RefTransaction[];
    addresses?: AccountAddresses;
    options: TransactionOptions;
    coinInfo: BitcoinNetworkInfo;
    identity?: string;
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
            { name: 'identity', type: 'string' },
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

        if (payload.unlockPath) {
            validateParams(payload.unlockPath, [
                { name: 'address_n', required: true, type: 'array' },
                { name: 'mac', required: true, type: 'string' },
            ]);
        }

        const coinInfo = getBitcoinNetwork(payload.coin);
        if (!coinInfo) {
            throw ERRORS.TypedError('Method_UnknownCoin');
        }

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

        if (payload.refTxs && payload.account?.transactions) {
            console.warn(
                'two sources of referential transactions were passed. payload.refTxs have precedence',
            );
        }
        const refTxs = validateReferencedTransactions({
            transactions: payload.refTxs || payload.account?.transactions,
            inputs,
            outputs,
            coinInfo,
            addresses: payload.account?.addresses,
        });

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
            options: enhanceSignTx(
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
            identity: payload.identity,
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
            const { inputs, outputs, coinInfo } = this.params;
            const { refTxs } = this.params;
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
                totalSpent: inputsTotal.toString(),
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

    private async fetchAddresses(blockchain: Blockchain) {
        const device = this.getDevice();
        const {
            params: { inputs, coinInfo },
        } = this;

        // TODO: validate inputs address_n's === same account
        const accountPath = inputs.find(i => i.address_n);
        if (!accountPath?.address_n) {
            throw ERRORS.TypedError('Runtime', 'Account not found');
        }
        const address_n = accountPath.address_n.slice(0, 3);
        const node = await device.getCommands().getHDNode({ address_n }, { coinInfo });
        const account = await blockchain.getAccountInfo({
            descriptor: node.xpubSegwit || node.xpub,
            details: 'tokens',
        });

        return account.addresses;
    }

    private async fetchRefTxs(
        sendCoreMessage: MethodContext['sendCoreMessage'],
        useLegacySignProcess: boolean,
    ) {
        const {
            params: { inputs, outputs, options, coinInfo, identity, addresses },
        } = this;

        const requiredRefTxs = requireReferencedTransactions(inputs, options, coinInfo);
        const refTxsIds = requiredRefTxs ? getReferencedTransactions(inputs) : [];
        const origTxsIds = !useLegacySignProcess ? getOrigTransactions(inputs, outputs) : [];

        if (!refTxsIds.length && !origTxsIds.length) {
            return [];
        }

        // validate and initialize backend
        assertBackendSupported(coinInfo);
        const blockchain = await initBlockchain(coinInfo, sendCoreMessage, identity);

        const refTxs = !refTxsIds.length
            ? []
            : await blockchain
                  .getTransactionHexes(refTxsIds)
                  .then(parseTransactionHexes(coinInfo.network))
                  .then(rawTxs => transformReferencedTransactions(rawTxs));

        const origTxs = !origTxsIds.length
            ? []
            : await blockchain
                  .getTransactionHexes(origTxsIds)
                  .then(parseTransactionHexes(coinInfo.network))
                  .then(async rawOrigTxs => {
                      // if sender account addresses not provided, fetch account info from the blockbook
                      const accountAddresses = addresses ?? (await this.fetchAddresses(blockchain));
                      if (!accountAddresses) return [];

                      return transformOrigTransactions(
                          rawOrigTxs,
                          coinInfo,
                          inputs,
                          accountAddresses,
                      );
                  });

        return refTxs.concat(origTxs);
    }

    async run({ sendCoreMessage }: MethodContext) {
        const device = this.getDevice();
        const { params } = this;
        const { inputs, outputs, coinInfo } = params;
        const useLegacySignProcess = !!device.unavailableCapabilities.replaceTransaction;
        const refTxs =
            params.refTxs ?? (await this.fetchRefTxs(sendCoreMessage, useLegacySignProcess));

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

        const signTxMethod = !useLegacySignProcess ? signTx : signTxLegacy;
        const sign = async (typedCall: TypedCall) => {
            if (this.preauthorized) {
                await device.getCommands().preauthorize(true);
            } else if (params.unlockPath) {
                await device.getCommands().unlockPath(params.unlockPath);
            }

            device.startPiggybackAck();
            const signed = await signTxMethod({ ...params, refTxs, typedCall });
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
                  ({ call }) => sign(call),
              )
            : await sign(device.getCommands().typedCall);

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

        if (params.push) {
            // validate backend
            assertBackendSupported(coinInfo);
            const blockchain = await initBlockchain(coinInfo, sendCoreMessage, params.identity);
            const txid = await blockchain.pushTransaction(response.serializedTx);

            return {
                ...response,
                txid,
            };
        }

        return response;
    }
}
