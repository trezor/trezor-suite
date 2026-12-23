import { type TranslationKey } from '@suite/intl';
import { type NetworkType } from '@suite-common/wallet-config';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';

export type NetworkDetailRow = {
    label: TranslationKey;
    value: string;
};

type GetNetworkDetailRowsParams = {
    transaction: WalletAccountTransaction;
    networkType: NetworkType;
};

const WEI_PER_GWEI = 1e9;

const toGwei = (wei: string | undefined) => {
    const value = Number(wei);

    return wei === undefined || Number.isNaN(value) ? undefined : `${value / WEI_PER_GWEI} Gwei`;
};

type Candidate = {
    label: TranslationKey;
    value: string | number | undefined;
};

/**
 * The network's own figures of a transaction. A row Suite has no data for is left out: a
 * placeholder would read as a real value. Bitcoin-like networks have none, because their inputs,
 * outputs and fee rate are in the overview.
 */
export const getNetworkDetailRows = ({
    transaction,
    networkType,
}: GetNetworkDetailRowsParams): NetworkDetailRow[] => {
    const { ethereumSpecific, cardanoSpecific, tronSpecific, details, blockHeight } = transaction;

    const getCandidates = (): Candidate[] => {
        switch (networkType) {
            case 'ethereum':
                return [
                    { label: 'TR_NS_TX_NONCE', value: ethereumSpecific?.nonce },
                    { label: 'TR_NS_TX_GAS_USED', value: ethereumSpecific?.gasUsed },
                    { label: 'TR_NS_TX_BASE_FEE', value: toGwei(ethereumSpecific?.baseFeePerGas) },
                    {
                        label: 'TR_NS_TX_PRIORITY_FEE',
                        value: toGwei(ethereumSpecific?.maxPriorityFeePerGas),
                    },
                    { label: 'TR_NS_TX_L1_FEE', value: ethereumSpecific?.l1Fee },
                    { label: 'TR_NS_TX_METHOD', value: ethereumSpecific?.parsedData?.name },
                ];
            case 'cardano':
                return [
                    { label: 'TR_NS_TX_INPUTS', value: details.vin.length || undefined },
                    { label: 'TR_NS_TX_OUTPUTS', value: details.vout.length || undefined },
                    { label: 'TR_NS_TX_DEPOSIT', value: cardanoSpecific?.deposit },
                ];
            case 'tron':
                return [
                    { label: 'TR_NS_TX_ENERGY', value: tronSpecific?.energyUsageTotal },
                    { label: 'TR_NS_TX_BANDWIDTH', value: tronSpecific?.bandwidthUsage },
                ];
            case 'ripple':
            case 'stellar':
                return [
                    {
                        label: 'TR_NS_TX_LEDGER',
                        value:
                            blockHeight !== undefined && blockHeight > 0 ? blockHeight : undefined,
                    },
                ];
            default:
                return [];
        }
    };

    return getCandidates().flatMap(({ label, value }) =>
        value === undefined || value === '' ? [] : [{ label, value: String(value) }],
    );
};
