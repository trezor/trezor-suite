import {
    type AccountAddresses,
    type AccountInfo,
    type AssetBalance,
    type BlockfrostAccountInfo,
    type BlockfrostEpochParameters,
    type BlockfrostTransaction,
    type BlockfrostUtxos,
    type CardanoProtocolParameters,
    type CardanoStakingInfo,
    type ParseAssetResult,
    type TokenInfo,
    type TokenTransfer,
    type Transaction,
    type TransferType,
    type Utxo,
    type VinVout,
    cardanoStakingInfoSchema,
} from '@trezor/blockchain-link-types';
import { isNotNullOrUndefined } from '@trezor/utils';
import { BigNumber, type BigNumberValue } from '@trezor/utils/src/bigNumber';

import {
    enhanceVinVout,
    filterTargets,
    filterTargetsBySet,
    sumVinVout,
    transformTarget,
} from './utils';

export const transformUtxos = (utxos: BlockfrostUtxos[]): Utxo[] => {
    const result: Utxo[] = [];
    utxos.forEach(utxo =>
        utxo.utxoData.amount.forEach(u => {
            result.push({
                address: utxo.address,
                txid: utxo.utxoData.tx_hash,
                confirmations: utxo.blockInfo.confirmations,
                blockHeight: utxo.blockInfo.height || 0,
                amount: u.quantity,
                vout: utxo.utxoData.output_index,
                path: utxo.path,
                cardanoSpecific: {
                    unit: u.unit,
                },
            });
        }),
    );

    return result;
};

const hexToString = (input: string): string => {
    let str = '';
    for (let n = 0; n < input.length; n += 2) {
        str += String.fromCharCode(parseInt(input.substring(n, n + 2), 16));
    }

    return str;
};

const getSubtype = (
    tx: Pick<BlockfrostTransaction, 'txData'>,
    totalInput: BigNumberValue,
    totalOutput: BigNumberValue,
    allOutputsAreChange: boolean,
) => {
    const { withdrawal_count, stake_cert_count, delegation_count, deposit, fees } = tx.txData;

    // Deregistering needs an empty reward account, so a withdrawal here means unstake, not claim.
    if (withdrawal_count > 0 && stake_cert_count === 0) {
        return 'withdrawal';
    }

    // governance_delegation is detected heuristically.
    // Blockfrost txData does not expose governance (DRep) certificates, so we infer it as:
    // - no withdrawals
    // - no stake or pool delegation certificates
    // - zero deposit
    // - self transaction where totalInput === totalOutput + fee
    // - all outputs go to change addresses (no value transfer)
    // - non-zero fee
    // This may still misclassify rare fee-only self transactions.
    if (
        withdrawal_count === 0 &&
        stake_cert_count === 0 &&
        delegation_count === 0 &&
        new BigNumber(deposit || 0).isZero()
    ) {
        const fee = new BigNumber(fees || 0);
        const isFeeOnly =
            fee.gt(0) && new BigNumber(totalInput).eq(new BigNumber(totalOutput).plus(fee));

        if (isFeeOnly && allOutputsAreChange) {
            return 'governance_delegation';
        }
    }

    if (stake_cert_count === 0 && delegation_count === 0) return;

    if (stake_cert_count > 0) {
        if (new BigNumber(deposit).gt(0)) {
            // transaction could both register staking address and delegate stake at the same time. In that case we treat it as "stake registration"
            return 'stake_registration';
        }

        return 'stake_deregistration';
    }

    if (delegation_count > 0) {
        return 'stake_delegation';
    }
};

export const parseAsset = (hex: string): ParseAssetResult => {
    const policyIdSize = 56;
    const policyId = hex.slice(0, policyIdSize);
    const assetNameInHex = hex.slice(policyIdSize);
    const assetName = hexToString(assetNameInHex);

    return {
        policyId,
        assetName,
    };
};

export const transformToken = (token: AssetBalance) => {
    const { policyId, assetName } = parseAsset(token.unit);

    const symbol = token.ticker || assetName || token.fingerprint!;

    return {
        name: token.name || symbol,
        contract: token.unit,
        symbol,
        decimals: token.decimals,
        fingerprint: token.fingerprint!,
        policyId,
    };
};

export const transformTokenInfo = (
    tokens: BlockfrostAccountInfo['tokens'],
): TokenInfo[] | undefined => {
    if (!tokens || !Array.isArray(tokens)) {
        return undefined;
    }

    const info = tokens.map(token => ({
        balance: token.quantity,
        standard: 'BLOCKFROST' as const,
        ...transformToken(token),
    }));

    return info.length > 0 ? info : undefined;
};

export const transformInputOutput = (
    data: BlockfrostTransaction['txUtxos']['inputs'] | BlockfrostTransaction['txUtxos']['outputs'],
    asset = 'lovelace',
): VinVout[] =>
    data.map(utxo => ({
        n: utxo.output_index,
        addresses: [utxo.address],
        isAddress: true,
        value: utxo.amount.find(a => a.unit === asset)?.quantity ?? '0',
    }));

const getGain = (spent: VinVout[], received: VinVout[]) =>
    new BigNumber(received.reduce(sumVinVout, 0)).minus(spent.reduce(sumVinVout, 0));

export const filterTokenTransfers = (
    accountAddress: AccountAddresses,
    tx: BlockfrostTransaction,
    type: TransferType,
): TokenTransfer[] => {
    const transfers: TokenTransfer[] = [];
    const myNonChangeAddresses = accountAddress.used.concat(accountAddress.unused);
    const myAddresses = accountAddress.change.concat(myNonChangeAddresses);
    const isOwnAddress = (address: string) => myAddresses.some(a => a.address === address);
    tx.txUtxos.outputs.forEach(output => {
        output.amount
            .filter(a => a.unit !== 'lovelace')
            .forEach(asset => {
                const tokenUnit = asset.unit;

                const inputs = transformInputOutput(tx.txUtxos.inputs, tokenUnit);
                const outputs = transformInputOutput(tx.txUtxos.outputs, tokenUnit);
                const outgoing = filterTargets(myAddresses, inputs); // inputs going from account address
                const incoming = filterTargets(myAddresses, outputs); // outputs to account address
                const isChange = accountAddress.change.find(a => a.address === output.address);

                if (incoming.length === 0 && outgoing.length === 0) return null;

                // A transaction the account pays for can also bring tokens in (a purchase, a mint)
                // or move the reserves of a pool, so it lists what each side gained in total.
                const isOwnOutput = isOwnAddress(output.address);
                const ownGain = getGain(outgoing, incoming);
                const gain = isOwnOutput
                    ? ownGain
                    : BigNumber.min(
                          ownGain.negated(),
                          getGain(
                              filterTargets(output.address, inputs),
                              filterTargets(output.address, outputs),
                          ),
                      );
                const isListed = transfers.some(
                    ({ contract, to }) =>
                        contract === tokenUnit && (isOwnOutput || to === output.address),
                );
                if (type === 'sent' && (gain.lte(0) || isListed)) return null;
                const transferType = type === 'sent' && isOwnOutput ? 'recv' : type;

                const incomingForOutput = filterTargets(
                    myNonChangeAddresses,
                    transformInputOutput([output], tokenUnit),
                );

                let amount = '0';
                if (type === 'sent') {
                    amount = gain.toString();
                } else if (type === 'recv') {
                    amount = incomingForOutput.reduce(sumVinVout, 0).toString();
                } else if (type === 'self' && !isChange) {
                    amount = incomingForOutput.reduce(sumVinVout, 0).toString();
                }

                // fingerprint is always defined on tokens
                if (amount === '0' || !asset.fingerprint) return null;

                transfers.push({
                    ...transformToken(asset),
                    type: transferType,
                    amount: amount.toString(),
                    from:
                        transferType === 'sent' || transferType === 'self'
                            ? tx.address
                            : tx.txUtxos.inputs.find(
                                  i =>
                                      !isOwnAddress(i.address) &&
                                      i.amount.find(a => a.unit === tokenUnit),
                              )?.address || '',
                    to: type === 'recv' ? tx.address : output.address,
                    standard: 'BLOCKFROST',
                });
            });
    });

    return transfers.filter(isNotNullOrUndefined);
};

// The account side of `transformTransaction`, indexed once per account page instead of once per
// transaction.
type AccountAddressIndex = {
    accountAddress?: AccountAddresses;
    allSet: ReadonlySet<string>;
};

// TODO does 'descriptor' branch make sense for Cardano or was it just copypaste from blockbook?
const indexAccountAddresses = (
    addressesOrDescriptor?: AccountAddresses | string,
): AccountAddressIndex => {
    const [accountAddress, descriptor] =
        typeof addressesOrDescriptor === 'object'
            ? [addressesOrDescriptor, undefined]
            : [undefined, addressesOrDescriptor];

    return {
        accountAddress,
        allSet: new Set(
            accountAddress
                ? accountAddress.change
                      .concat(accountAddress.used, accountAddress.unused)
                      .map(a => a.address)
                : (descriptor && [descriptor]) || [],
        ),
    };
};

const transformIndexedTransaction = (
    blockfrostTxData: BlockfrostTransaction | Pick<BlockfrostTransaction, 'txData'>,
    { accountAddress, allSet: myAddressSet }: AccountAddressIndex,
): Transaction => {
    const fullData = ((data: typeof blockfrostTxData): data is BlockfrostTransaction =>
        'txUtxos' in data)(blockfrostTxData);

    let type: Transaction['type'];
    let targets: VinVout[] = [];
    let amount: BigNumberValue =
        blockfrostTxData.txData.output_amount.find(b => b.unit === 'lovelace')?.quantity || '0';
    const fee = blockfrostTxData.txData.fees;

    // total withdrawal amount for withdrawal transaction (sent to self tx)
    let withdrawal: string | undefined;

    // refundable fee for registering staking address (sent to self tx with stake registration cert)
    let deposit: string | undefined;

    const inputs = fullData ? transformInputOutput(blockfrostTxData.txUtxos.inputs) : [];
    const outputs = fullData ? transformInputOutput(blockfrostTxData.txUtxos.outputs) : [];
    const vinLength = Array.isArray(inputs) ? inputs.length : 0;
    const voutLength = Array.isArray(outputs) ? outputs.length : 0;
    const outgoing = filterTargetsBySet(myAddressSet, inputs);
    const incoming = filterTargetsBySet(myAddressSet, outputs);
    const internal = accountAddress ? filterTargets(accountAddress.change, outputs) : [];
    const totalInput = inputs.reduce(sumVinVout, 0);
    const totalOutput = outputs.reduce(sumVinVout, 0);
    const allOutputsAreChange =
        fullData &&
        blockfrostTxData.txUtxos.outputs.every(o =>
            accountAddress?.change.some(c => c.address === o.address),
        );

    if (outgoing.length === 0 && incoming.length === 0) {
        type = 'unknown';
    } else if (
        vinLength > 0 &&
        voutLength > 0 &&
        outgoing.length === vinLength &&
        incoming.length === voutLength
    ) {
        // all inputs and outputs are mine
        type = 'self';
        targets = outputs.filter(o => !internal.includes(o));
        // recalculate amount, amount spent is just a fee
        amount = blockfrostTxData.txData.fees;

        const depositBn = new BigNumber(blockfrostTxData.txData.deposit || 0);
        if (!depositBn.isZero()) {
            // deposit paid for stake address registration
            deposit = depositBn.abs().toString(); // +2ADA register, -2ADA deregister
        }

        if (blockfrostTxData.txData.withdrawal_count > 0) {
            // Outputs plus fee exceed inputs by the withdrawal and any refunded deposit.
            // `deposit` is negative on a deregistration, so adding it back cancels the refund.
            const extra = new BigNumber(totalOutput)
                .plus(blockfrostTxData.txData.fees || 0)
                .minus(totalInput);
            withdrawal = extra.plus(depositBn).abs().toString();
        }
    } else if (outgoing.length === 0 && incoming.length > 0) {
        // none of the input is mine but and output or token transfer is mine
        type = 'recv';
        amount = '0';
        if (incoming.length > 0) {
            targets = incoming;
            // recalculate amount, sum all incoming vout
            amount = incoming.reduce(sumVinVout, 0);
        }
    } else {
        type = 'sent';
        targets = outputs.filter(o => !internal.includes(o));
        // regular targets
        if (voutLength) {
            // bitcoin-like transaction
            // sum all my inputs
            const myInputsSum = outgoing.reduce(sumVinVout, 0);
            // reduce sum by my outputs values
            const totalSpent = incoming.reduce(sumVinVout, 0);
            amount = new BigNumber(myInputsSum).minus(totalSpent).minus(fee ?? '0');
        }
    }

    const tokens =
        accountAddress && fullData
            ? filterTokenTransfers(accountAddress, blockfrostTxData, type)
            : [];

    return {
        type,
        txid: blockfrostTxData.txData.hash,
        blockTime: blockfrostTxData.txData.block_time,
        blockHeight: blockfrostTxData.txData.block_height || undefined,
        blockHash: blockfrostTxData.txData.block,
        amount: amount?.toString(),
        fee,
        targets: targets.map(t => transformTarget(t, incoming)),
        tokens,
        internalTransfers: [],
        cardanoSpecific: {
            subtype: getSubtype(blockfrostTxData, totalInput, totalOutput, allOutputsAreChange),
            withdrawal,
            deposit,
        },
        feeRate: undefined,
        details: {
            vin: inputs.map(enhanceVinVout(myAddressSet)),
            vout: outputs.map(enhanceVinVout(myAddressSet)),
            size: blockfrostTxData.txData.size,
            totalInput: totalInput.toString(),
            totalOutput: totalOutput.toString(),
        },
    };
};

/**
 * Indexes the account's addresses once and returns the transform to map over a page of its
 * transactions; `transformTransaction` rebuilds that index on every call.
 */
export const createTransactionTransformer = (addressesOrDescriptor?: AccountAddresses | string) => {
    const index = indexAccountAddresses(addressesOrDescriptor);

    return (
        blockfrostTxData: BlockfrostTransaction | Pick<BlockfrostTransaction, 'txData'>,
    ): Transaction => transformIndexedTransaction(blockfrostTxData, index);
};

export const transformTransaction = (
    blockfrostTxData: BlockfrostTransaction | Pick<BlockfrostTransaction, 'txData'>,
    addressesOrDescriptor?: AccountAddresses | string,
): Transaction =>
    transformIndexedTransaction(blockfrostTxData, indexAccountAddresses(addressesOrDescriptor));

const parseCardanoStakingInfo = (staking: unknown): CardanoStakingInfo | undefined => {
    const result = cardanoStakingInfoSchema.safeParse(staking);

    return result.success ? result.data : undefined;
};

export const transformAccountInfo = (info: BlockfrostAccountInfo): AccountInfo => {
    const blockfrostTxs = info.history.transactions;
    const staking = parseCardanoStakingInfo(info.misc?.staking);

    const result = {
        ...info,
        misc: staking ? { staking } : undefined,
        tokens: transformTokenInfo(info.tokens),
        history: {
            ...info.history,
            transactions: !blockfrostTxs
                ? []
                : blockfrostTxs.map(
                      createTransactionTransformer(info.addresses ?? info.descriptor),
                  ),
        },
    };

    return result;
};

export const transformProtocolParameters = (
    parameters: BlockfrostEpochParameters,
): CardanoProtocolParameters => ({
    epoch: parameters.epoch,
    minFeeA: parameters.min_fee_a.toString(),
    minFeeB: parameters.min_fee_b.toString(),
    maxTxSize: parameters.max_tx_size,
    maxValueSize: parameters.max_val_size === null ? null : Number(parameters.max_val_size),
    keyDeposit: parameters.key_deposit,
    poolDeposit: parameters.pool_deposit,
    coinsPerUtxoByte: parameters.coins_per_utxo_size,
});
