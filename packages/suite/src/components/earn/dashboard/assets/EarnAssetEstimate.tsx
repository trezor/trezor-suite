import { FormattedCryptoAmount } from '@suite/amount';
import { HiddenPlaceholder } from '@suite/discreet-mode';
import { Translation } from '@suite/intl';
import { type EarnAsset, useEarnAssetEstimate } from '@suite-common/earn';
import { useFormatters } from '@suite-common/formatters';
import { toTokenSymbol } from '@suite-common/tokens';
import { asBaseCurrencyAmount } from '@suite-common/wallet-types';
import { Box, Column, Text } from '@trezor/components';
import { BigNumber } from '@trezor/utils';

type EarnAssetEstimateProps = {
    asset: EarnAsset;
};

export const EarnAssetEstimate = ({ asset }: EarnAssetEstimateProps) => {
    const { BaseCurrencyAmountFormatter } = useFormatters();
    const estimate = useEarnAssetEstimate(asset);

    if (estimate === null) return null;

    return (
        <Box
            backgroundColor="elementFillBrandSofter"
            borderRadius={8}
            padding={{ vertical: 4, horizontal: 8 }}
            data-testid={`@earn/asset/${asset.key}/estimate`}
        >
            <Column alignItems="flex-start">
                <HiddenPlaceholder>
                    <Text typographyStyle="body-sm-strong" intent="brand">
                        <Translation
                            id="TR_EARN_ASSET_YEARLY_ESTIMATE"
                            values={{
                                amount: BaseCurrencyAmountFormatter.format(
                                    asBaseCurrencyAmount(new BigNumber(estimate.yearlyFiatAmount)),
                                ),
                            }}
                        />
                    </Text>
                </HiddenPlaceholder>
                <Text typographyStyle="body-xs" intent="neutral" priority="secondary">
                    <Translation
                        id="TR_EARN_ASSET_ESTIMATE_BALANCE"
                        values={{
                            amount: (
                                <FormattedCryptoAmount
                                    value={estimate.availableAmount}
                                    networkSymbol={
                                        asset.contractAddress === null
                                            ? asset.networkSymbol
                                            : toTokenSymbol(asset.symbol)
                                    }
                                    contractAddress={asset.contractAddress}
                                    isCompact
                                />
                            ),
                        }}
                    />
                </Text>
            </Column>
        </Box>
    );
};
