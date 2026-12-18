import { type ReactNode } from 'react';
import { useSelector } from 'react-redux';

import styled, { useTheme } from 'styled-components';

import {
    AssetSymbol,
    AssetValue,
    TotalBalanceHeadline,
    UNAVAILABLE_ASSET_VALUE,
} from '@suite/assets';
import { Translation } from '@suite/intl';
import { type AssetFiatBalance, calculateAssetsPercentage } from '@suite-common/assets';
import { selectIsDiscreteModeActive } from '@suite-common/discreet-mode';
import { useFormatters } from '@suite-common/formatters';
import { selectNetworkConfigs } from '@suite-common/networks';
import { asBaseCurrencyAmount } from '@suite-common/wallet-types';
import { Card, Column, Grid, Row, Text } from '@trezor/components';
import { BigNumber } from '@trezor/utils';

import { type AccountFolderAsset } from './accountFolderSelectors';

const Chart = styled.div`
    position: relative;
    display: grid;
    place-items: center;
    min-width: 156px;
    aspect-ratio: 1;
    padding: 24px;

    svg {
        position: absolute;
        inset: 0;
        width: 100%;
        pointer-events: none;
    }
`;

const MAX_SLICES = 6;
const SLICE_GAP_PERCENT = 0.55;

const getAllocation = (assets: AccountFolderAsset[]) => {
    const priced = assets.filter(asset => asset.fiatBalance?.gt(0));
    const visibleCount = priced.length > MAX_SLICES ? MAX_SLICES - 1 : priced.length;
    const slices: Array<AssetFiatBalance & { asset: AccountFolderAsset | null }> = priced
        .slice(0, visibleCount)
        .map(asset => ({ asset, symbol: asset.assetKey, fiatBalance: asset.fiatBalance }));

    if (priced.length > visibleCount) {
        const rest = priced
            .slice(visibleCount)
            .reduce((sum, asset) => sum.plus(asset.fiatBalance ?? 0), new BigNumber(0));

        slices.push({ asset: null, symbol: 'other', fiatBalance: asBaseCurrencyAmount(rest) });
    }

    return calculateAssetsPercentage(slices);
};

type FolderAllocationProps = {
    assets: AccountFolderAsset[];
    total: BigNumber | undefined;
    isApproximate: boolean;
    actions: ReactNode;
    emptyState?: ReactNode;
};

export const FolderAllocation = ({
    assets,
    total,
    isApproximate,
    actions,
    emptyState,
}: FolderAllocationProps) => {
    const theme = useTheme();
    const isDiscreet = useSelector(selectIsDiscreteModeActive);
    const networks = useSelector(selectNetworkConfigs);
    const { NetworkNameFormatter, PercentageFormatter } = useFormatters();
    const single = assets.length === 1 ? assets[0] : undefined;
    const colors = [
        theme.elementFillBrandBold,
        theme.elementFillInfoBold,
        theme.elementFillAccentVioletBold,
        theme.elementFillWarningBold,
        theme.elementFillCriticalBold,
        theme.contentBrand,
    ];
    const slices = getAllocation(assets).map((slice, index, allocations) => {
        const { asset } = slice;
        const network =
            asset && !asset.contractAddress
                ? networks.find(item => item.symbol === asset.networkSymbol)
                : undefined;

        // Cap the gap so that even a small holding keeps a visible arc.
        const gap =
            allocations.length === 1 ? 0 : Math.min(SLICE_GAP_PERCENT, slice.fiatPercentage / 10);

        return {
            ...slice,
            arcLength: slice.fiatPercentage - gap,
            color: asset ? (network?.color ?? colors[index]) : theme.elementFillNeutralBold,
        };
    });

    const legend = single ? (
        <Column gap={4}>
            <Text typographyStyle="headline-sm">
                <AssetValue
                    amount={single.amount}
                    networkSymbol={single.networkSymbol}
                    contractAddress={single.contractAddress}
                    isCompact
                />
            </Text>
            <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                <NetworkNameFormatter value={single.networkSymbol} />
            </Text>
        </Column>
    ) : (
        <Grid
            columns={slices.length > 3 ? 'repeat(auto-fit, minmax(192px, 1fr))' : 1}
            rowGap={10}
            columnGap={32}
        >
            {slices.map(({ asset, color, fiatPercentage, symbol }) => (
                <Row key={symbol} gap={8}>
                    <svg aria-hidden="true" width="10" height="10">
                        <circle
                            cx="5"
                            cy="5"
                            r="5"
                            fill={isDiscreet ? theme.borderNeutral : color}
                        />
                    </svg>
                    <Row gap={8} flex="1" overflow="hidden">
                        {asset ? (
                            <>
                                <Text typographyStyle="body-md-strong">
                                    <AssetSymbol
                                        networkSymbol={asset.networkSymbol}
                                        contractAddress={asset.contractAddress}
                                        isTruncated
                                    />
                                </Text>
                                <Text
                                    typographyStyle="body-sm"
                                    intent="neutral"
                                    priority="secondary"
                                    ellipsisLineCount={1}
                                >
                                    <NetworkNameFormatter value={asset.networkSymbol} />
                                </Text>
                            </>
                        ) : (
                            <Translation id="TR_FOLDER_OTHER_ASSETS" />
                        )}
                    </Row>
                    <Text typographyStyle="body-sm-strong" intent="neutral" priority="secondary">
                        {isDiscreet
                            ? '•••'
                            : PercentageFormatter.format(
                                  fiatPercentage < 0.1
                                      ? fiatPercentage
                                      : Math.round(fiatPercentage * 10) / 10,
                                  {
                                      withSymbol: true,
                                  },
                              )}
                    </Text>
                </Row>
            ))}
        </Grid>
    );

    return (
        <Card>
            <Row
                gap={48}
                flexWrap="wrap"
                justifyContent="center"
                alignItems="center"
                padding={{ vertical: 8 }}
            >
                {!emptyState && (
                    <Chart>
                        <svg aria-hidden="true" viewBox="0 0 100 100" fill="none" strokeWidth="10">
                            {isDiscreet || slices.length === 0 ? (
                                <circle cx="50" cy="50" r="45" stroke={theme.borderNeutral} />
                            ) : (
                                slices.map(slice => (
                                    <circle
                                        key={slice.symbol}
                                        cx="50"
                                        cy="50"
                                        r="45"
                                        transform="rotate(-90 50 50)"
                                        stroke={slice.color}
                                        pathLength="100"
                                        strokeDasharray={`${slice.arcLength} 100`}
                                        strokeDashoffset={-slice.fiatPercentageOffset}
                                    />
                                ))
                            )}
                        </svg>
                        <Column alignItems="center">
                            <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                                <Translation id="TR_HOME_ASSET_TOTAL_BALANCE" />
                            </Text>
                            <TotalBalanceHeadline
                                fiatValue={total}
                                isApproximate={isApproximate}
                                fallback={UNAVAILABLE_ASSET_VALUE}
                                typographyStyle="headline-md"
                                data-testid="@account-folder/total"
                            />
                        </Column>
                    </Chart>
                )}
                <Column
                    gap={20}
                    flex="1"
                    minWidth={230}
                    maxWidth={520}
                    minHeight={144}
                    justifyContent="space-between"
                >
                    <Column flex="1" justifyContent="center">
                        {emptyState ?? legend}
                    </Column>
                    {actions}
                </Column>
            </Row>
        </Card>
    );
};
