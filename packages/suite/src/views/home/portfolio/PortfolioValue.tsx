import { useSelector } from 'react-redux';

import { AssetFiatValue, UNAVAILABLE_ASSET_VALUE } from '@suite/assets';
import { selectIsDiscreteModeActive } from '@suite-common/discreet-mode';
import { useFormatters } from '@suite-common/formatters';
import { selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { asBaseCurrencyAmount } from '@suite-common/wallet-types';
import { Icon, ProgressBar, Row, Table, Text } from '@trezor/components';
import { CaretRightIcon } from '@trezor/icons';
import { type BigNumber } from '@trezor/utils';

import { selectPortfolio } from './portfolioSelectors';

type PortfolioValueProps = {
    total: BigNumber | undefined;
    isApproximate: boolean;
    hasDetail: boolean;
};

export const PortfolioValue = ({ total, isApproximate, hasDetail }: PortfolioValueProps) => {
    const { total: walletTotal, isApproximate: isWalletPartial } = useSelector(selectPortfolio);
    const isDiscovering = useSelector(selectHasRunningDiscovery);
    const isDiscreet = useSelector(selectIsDiscreteModeActive);
    const { PercentageFormatter } = useFormatters();

    const percent =
        total && walletTotal && walletTotal.gt(0) && !isWalletPartial && !isDiscovering
            ? total.div(walletTotal).times(100).toNumber()
            : undefined;

    const unavailable = isDiscreet ? '•••' : UNAVAILABLE_ASSET_VALUE;

    return (
        <>
            <Table.Cell align="end">
                {isDiscreet || percent === undefined ? (
                    unavailable
                ) : (
                    <Row gap={12} width="100%" justifyContent="flex-end">
                        <ProgressBar value={percent} />
                        <Text typographyStyle="body-sm" priority="secondary">
                            {PercentageFormatter.format(
                                percent > 0 && percent < 0.1
                                    ? percent
                                    : Math.round(percent * 10) / 10,
                                { withSymbol: true },
                            )}
                        </Text>
                    </Row>
                )}
            </Table.Cell>
            <Table.Cell align="end">
                <Row justifyContent="flex-end" gap={12} padding={{ right: hasDetail ? 0 : 28 }}>
                    <Text typographyStyle="body-md-strong">
                        {isApproximate && total !== undefined && '≈ '}
                        <AssetFiatValue amount={total ? asBaseCurrencyAmount(total) : null} />
                    </Text>
                    {hasDetail && <Icon as={CaretRightIcon} size={16} priority="secondary" />}
                </Row>
            </Table.Cell>
        </>
    );
};
