import { FormattedCryptoAmount } from '@suite/amount';
import { useTranslation } from '@suite/intl';
import { type TronFeeBreakdown } from '@suite-common/wallet-utils';
import { Column, Text } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

type TronFeeContentProps = {
    symbol: NetworkSymbol;
    tronFees: TronFeeBreakdown | null;
};

export const TronFeeContent = ({ symbol, tronFees }: TronFeeContentProps) => {
    const { translationString } = useTranslation();

    return (
        <Column alignItems="flex-end" gap={4}>
            {tronFees?.trxBurned && !tronFees.trxBurned.isZero() && (
                <FormattedCryptoAmount
                    disableHiddenPlaceholder
                    value={tronFees.trxBurned.toString()}
                    networkSymbol={symbol}
                />
            )}
            {tronFees?.coveredEnergy.gt(0) && (
                <Text>
                    {translationString('TR_TRON_FEE_ENERGY', {
                        count: tronFees.coveredEnergy.toNumber(),
                    })}
                </Text>
            )}
            {tronFees?.coveredBandwidth.gt(0) && (
                <Text>
                    {translationString('TR_TRON_FEE_BANDWIDTH', {
                        count: tronFees.coveredBandwidth.toNumber(),
                    })}
                </Text>
            )}
        </Column>
    );
};
