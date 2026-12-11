import { type Network, getNetwork } from '@suite-common/wallet-config';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import { type BlockchainEstimatedFeeLevel } from '@trezor/blockchain-core';
import { type FeeLevel } from '@trezor/connect';
import { asCoinSymbol } from '@trezor/connect-common';
import { isEip1559 } from '@trezor/network-ethereum-suite-common';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

const NETWORK_FEE_OVERRIDES: Record<
    string,
    { minFeePerUnit: Partial<Record<FeeLevel['label'], string>> }
> = {
    bitcoin: {
        minFeePerUnit: {
            normal: '0.2',
            high: '2',
        },
    },
} as const;

export const ETHEREUM_ADJUST_GAS_LIMIT = '1.25';

// sort FeeLevels in reversed order (Low > High)
// TODO: consider to use same order in @trezor/connect to avoid double sorting
const order: FeeLevel['label'][] = ['low', 'economy', 'normal', 'high'];

export const sortLevels = (levelA: FeeLevel, levelB: FeeLevel) =>
    order.indexOf(levelA.label) - order.indexOf(levelB.label);

type GetEip1559AvailabilityProps = {
    symbol: NetworkSymbol;
    feeLevel: FeeLevel;
};
const getEip1559Availability = ({ symbol, feeLevel }: GetEip1559AvailabilityProps) =>
    getNetwork(symbol).features.includes('eip1559') && isEip1559(feeLevel);

type GetNewFeeInfoProps = { network: Network };
export const getNewFeeInfo = async ({
    network,
}: GetNewFeeInfoProps): Promise<BlockchainEstimatedFeeLevel | undefined> => {
    const { symbol } = network;

    if (network.networkType === 'ethereum') {
        const result = await TrezorBlockchain.estimateFeeLevels({
            coin: asCoinSymbol(symbol),
            request: {
                blocks: [2],
                feeLevels: 'smart',
                specific: {
                    from: '0x0000000000000000000000000000000000000000',
                    to: '0x0000000000000000000000000000000000000000',
                },
            },
        });
        if (!result.success) return;

        const feeLevelBase = result.payload.levels.at(0);
        // should never occur, all coins have at least one fee level defined
        if (feeLevelBase === undefined) return;
        const isEip1559ActivatedAndAvailable = getEip1559Availability({
            symbol,
            feeLevel: feeLevelBase,
        });

        if (isEip1559ActivatedAndAvailable) return result.payload;

        return {
            ...result.payload,
            levels: [
                {
                    ...feeLevelBase,
                    baseFeePerGas: undefined,
                    maxFeePerGas: undefined,
                    maxPriorityFeePerGas: undefined,
                    label: 'normal' as const,
                },
            ],
        };
    }

    const result = await TrezorBlockchain.estimateFeeLevels({
        coin: asCoinSymbol(symbol),
        request: {
            feeLevels: 'smart',
        },
    });
    if (!result.success) return;

    if (network.symbol === 'btc') {
        const { bitcoin: bitcoinFeeOverride } = NETWORK_FEE_OVERRIDES;
        // @ts-expect-error: indexing with noUncheckedIndexedAccess
        const feeOverride: NonNullable<typeof bitcoinFeeOverride> = bitcoinFeeOverride;
        result.payload.levels.forEach(level => {
            const { minFeePerUnit } = feeOverride;
            const { label } = level;
            // @ts-expect-error: indexing with noUncheckedIndexedAccess
            const minFee: string = minFeePerUnit[label];
            if (minFee !== undefined && new BigNumber(level.feePerUnit).lte(minFee)) {
                level.feePerUnit = minFee;
            }
        });
    }

    return {
        ...result.payload,
        levels: result.payload.levels
            // hack to hide "low" fee option
            // (we do not want to change the connect API as it is a potentially breaking change)
            .filter(level => level.label !== 'low')
            .sort(sortLevels),
    };
};
