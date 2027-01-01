import { useMemo } from 'react';

import { events, injectDesktopAnalytics } from '@suite/analytics';
import { TotalBalanceHeadline } from '@suite/assets';
import { Translation } from '@suite/intl';
import { gotoThunk } from '@suite/router';
import {
    getEarnFiatAmountsByAsset,
    getYieldEarnOpportunities,
    selectEarnFiatValuations,
    selectEarnPositionsCount,
    selectEarnTotalFiatAmount,
    selectIsEarnFiatTotalIncomplete,
    selectIsEarnFiatTotalUnavailable,
    useEarnMissingRateTickersQuery,
} from '@suite-common/earn';
import { useYieldOpportunities } from '@suite-common/wallet-core';
import { Button, Card, Column, Divider, Grid, Row, Skeleton, Text } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { CaretRightIcon } from '@trezor/icons';
import { TokenIconSet } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';
import { BigNumber } from '@trezor/utils';

import { useDiscovery } from '#src/hooks/suite/useDiscovery';
import { useLayoutSize } from '#src/hooks/suite/useLayoutSize';
import { useSelector } from '#src/hooks/suite/useSelector';

import { EarnBalanceByAsset } from './EarnBalanceByAsset';
import { EarnOverviewClaim } from './EarnOverviewClaim';

export const EarnOverview = () => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const { isBelowLaptop } = useLayoutSize();
    const { isDiscoveryRunning } = useDiscovery();
    const { yieldOpportunities } = useYieldOpportunities();
    const { isFiatRatesLoading } = useEarnMissingRateTickersQuery();

    const positionsCount = useSelector(state =>
        selectEarnPositionsCount(state, yieldOpportunities),
    );
    const totalFiatAmount = useSelector(state =>
        selectEarnTotalFiatAmount(state, yieldOpportunities),
    );
    const isFiatTotalIncomplete = useSelector(state =>
        selectIsEarnFiatTotalIncomplete(state, yieldOpportunities, isFiatRatesLoading),
    );
    const isFiatTotalUnavailable = useSelector(state =>
        selectIsEarnFiatTotalUnavailable(state, yieldOpportunities, isFiatRatesLoading),
    );
    const valuations = useSelector(state => selectEarnFiatValuations(state, yieldOpportunities));
    const assetAmounts = useMemo(
        () => getEarnFiatAmountsByAsset(valuations, getYieldEarnOpportunities(yieldOpportunities)),
        [valuations, yieldOpportunities],
    );

    if (positionsCount === 0) return null;

    const openPositions = () => {
        analytics.report({
            type: events.navigateFlowEvent.name,
            payload: { action: 'navigate', type: 'earn-positions', from: 'earn-dashboard' },
        });
        dispatch(gotoThunk({ routeName: 'earn-positions' }));
    };

    return (
        <Card data-testid="@earn/overview">
            <Column gap={24} alignItems="stretch">
                <Grid columns={isBelowLaptop ? 1 : 3} gap={32} forceEqualColumns>
                    <Column gap={4} alignItems="flex-start">
                        <Text typographyStyle="body-md" intent="neutral" priority="secondary">
                            <Translation id="TR_EARN_EARNING_BALANCE" />
                        </Text>
                        {isDiscoveryRunning || isFiatRatesLoading ? (
                            <Skeleton width={160} height={40} animate />
                        ) : (
                            <TotalBalanceHeadline
                                fiatValue={
                                    isFiatTotalUnavailable
                                        ? undefined
                                        : new BigNumber(totalFiatAmount)
                                }
                                isApproximate={isFiatTotalIncomplete}
                                fallback={<Translation id="TR_EARN_N_A" />}
                                data-testid="@earn/dashboard/total-balance"
                            />
                        )}
                    </Column>

                    <EarnOverviewClaim />

                    <Row justifyContent="space-between" alignItems="center" gap={16}>
                        <Column gap={4} alignItems="flex-start">
                            <Text typographyStyle="body-md" intent="neutral" priority="secondary">
                                <Translation id="TR_EARN_ACTIVE_POSITIONS_LABEL" />
                            </Text>
                            <Row gap={12}>
                                <Text typographyStyle="headline-sm">{positionsCount}</Text>
                                {assetAmounts[0] && (
                                    <TokenIconSet
                                        symbol={assetAmounts[0].networkSymbol}
                                        tokens={assetAmounts.map(
                                            ({ contractAddress, networkSymbol, symbol }) => ({
                                                contract: contractAddress,
                                                networkSymbol,
                                                symbol,
                                            }),
                                        )}
                                        size={24}
                                        gap={8}
                                        isTransparent
                                    />
                                )}
                            </Row>
                        </Column>
                        <Button
                            size="small"
                            intent="neutral"
                            priority="secondary"
                            iconRight={CaretRightIcon}
                            onClick={openPositions}
                            data-testid="@earn/overview/my-positions"
                        >
                            <Translation id="TR_EARN_MY_POSITIONS" />
                        </Button>
                    </Row>
                </Grid>

                {assetAmounts.length > 1 && (
                    <>
                        <Divider margin={{ vertical: 0 }} />
                        <EarnBalanceByAsset assetAmounts={assetAmounts} />
                    </>
                )}
            </Column>
        </Card>
    );
};
