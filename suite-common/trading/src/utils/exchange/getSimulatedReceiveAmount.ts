import { type ExchangeTrade } from 'invity-api';

import {
    type AccountSummary,
    type NetworkTxSimulationResult,
    getAssetDiffTransferAmount,
    getEvmSimulationSummary,
    isTxSimulationResultWithMethods,
} from '@suite-common/tx-simulation';
import { BigNumber } from '@trezor/utils';

import { hasEip712SignDataType } from './exchangeUtils';
import { cryptoIdToNetworkSymbol, parseCryptoId } from '../../utils';

type EvmAssetDiff = AccountSummary['assets_diffs'][number];
type ReceiveAssetDiff = Extract<EvmAssetDiff, { asset_type: 'ERC20' | 'NATIVE' }>;
type SimulatedQuote = Pick<ExchangeTrade, 'send' | 'receive' | 'signData'>;

const isSameChainTrade = ({ send, receive }: SimulatedQuote) => {
    const sendNetworkSymbol = cryptoIdToNetworkSymbol(send);

    return (
        sendNetworkSymbol !== undefined && sendNetworkSymbol === cryptoIdToNetworkSymbol(receive)
    );
};

const isReceiveAssetDiff = (
    assetDiff: EvmAssetDiff,
    contractAddress: string | undefined,
): assetDiff is ReceiveAssetDiff => {
    if (contractAddress) {
        return (
            assetDiff.asset_type === 'ERC20' &&
            'address' in assetDiff.asset &&
            assetDiff.asset.address.toLowerCase() === contractAddress.toLowerCase()
        );
    }

    return assetDiff.asset_type === 'NATIVE';
};

/**
 * Extract how much of the quote's receive asset the user gets according to
 * a successful Blockaid simulation. Returns a decimal string in main units,
 * `'0'` when a same-chain swap receives none of it, or `null` when the amount
 * cannot be determined — callers are expected to fall back to the quote data.
 * EIP-712 orders always return `null`: signing the order moves no funds, so the
 * simulation never credits the receive asset.
 */
export const getSimulatedReceiveAmount = (
    result: NetworkTxSimulationResult | undefined,
    quote: SimulatedQuote | undefined,
): string | null => {
    // Stellar also has a top-level `simulation`, with a differently shaped account summary, so the
    // narrowing has to be by method. DEX quotes are EVM-only, so nothing else reaches this.
    const summary = isTxSimulationResultWithMethods(
        ['ethereumSignTransaction', 'ethereumSignTypedData'],
        result,
    )
        ? getEvmSimulationSummary(result.payload)
        : null;

    if (!quote?.receive || !summary || hasEip712SignDataType(quote)) {
        return null;
    }

    const missingReceiveAmount = isSameChainTrade(quote) ? '0' : null;

    const { contractAddress } = parseCryptoId(quote.receive);
    const assetDiff = summary.assetsDiffs.find((diff): diff is ReceiveAssetDiff =>
        isReceiveAssetDiff(diff, contractAddress),
    );

    if (!assetDiff || assetDiff.in.length === 0) {
        return missingReceiveAmount;
    }

    const decimals = 'decimals' in assetDiff.asset ? assetDiff.asset.decimals : undefined;
    let total = new BigNumber(0);

    for (const transfer of assetDiff.in) {
        const amount = getAssetDiffTransferAmount(transfer, decimals);

        // Do not display a partial amount when any incoming transfer cannot be valued.
        if (amount === null || amount.isNaN()) {
            return null;
        }

        total = total.plus(amount);
    }

    return total.isGreaterThan(0) ? total.toString() : missingReceiveAmount;
};
