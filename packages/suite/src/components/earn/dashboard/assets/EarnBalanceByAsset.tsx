import { useMemo } from 'react';

import { HiddenPlaceholder } from '@suite/discreet-mode';
import { Translation } from '@suite/intl';
import { type EarnAssetFiatAmount } from '@suite-common/earn';
import { useFormatters } from '@suite-common/formatters';
import { asBaseCurrencyAmount } from '@suite-common/wallet-types';
import { Box, Column, Row, SegmentedBar, Text } from '@trezor/components';
import { type Color } from '@trezor/theme';
import { BigNumber } from '@trezor/utils';

const ASSET_COLORS = [
    'elementFillBrandBold',
    'elementFillInfoBold',
    'elementFillWarningBold',
    'elementFillNeutralBold',
] as const satisfies readonly Color[];

const getAssetColor = (index: number): Color =>
    ASSET_COLORS[Math.min(index, ASSET_COLORS.length - 1)] ?? ASSET_COLORS[0];

type EarnBalanceByAssetProps = {
    assetAmounts: readonly EarnAssetFiatAmount[];
};

export const EarnBalanceByAsset = ({ assetAmounts }: EarnBalanceByAssetProps) => {
    const { BaseCurrencyAmountFormatter } = useFormatters();
    const segments = useMemo(
        () =>
            assetAmounts.map(({ fiatAmount }, index) => ({
                value: new BigNumber(fiatAmount).toNumber(),
                color: getAssetColor(index),
            })),
        [assetAmounts],
    );

    return (
        <Column gap={12} alignItems="stretch" data-testid="@earn/balance-by-asset">
            <Text typographyStyle="body-md" intent="neutral" priority="secondary">
                <Translation id="TR_EARN_BALANCE_BY_ASSET" />
            </Text>
            <SegmentedBar segments={segments} />
            <Row gap={24} rowGap={8} flexWrap="wrap">
                {assetAmounts.map(({ key, symbol, fiatAmount }, index) => (
                    <Row key={key} gap={8}>
                        <Box
                            width={12}
                            height={12}
                            borderRadius={4}
                            backgroundColor={getAssetColor(index)}
                        />
                        <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                            {symbol}
                        </Text>
                        <HiddenPlaceholder>
                            <Text typographyStyle="body-sm-strong">
                                {BaseCurrencyAmountFormatter.format(
                                    asBaseCurrencyAmount(new BigNumber(fiatAmount)),
                                )}
                            </Text>
                        </HiddenPlaceholder>
                    </Row>
                ))}
            </Row>
        </Column>
    );
};
