import { BaseCurrencyValue } from '@suite/amount';
import { Translation } from '@suite/intl';
import {
    type StakingEarningStatus,
    type StakingRateResult,
    isStakeInsideAccountBalance,
} from '@suite-common/earn-staking';
import { isPositiveBalance } from '@suite-common/wallet-utils';
import { Box, Card, Column, Row, SegmentedBar, Text, TextButton } from '@trezor/components';
import { ArrowRightIcon } from '@trezor/icons';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { type Color } from '@trezor/theme';

import { StakingRateText } from './StakingRateText';
import { StakingSplitLegendSquare } from './StakingSplitLegendSquare';

const AVAILABLE_COLOR = 'elementFillAccentVioletBold' satisfies Color;
const UNSTAKED_COLOR = 'elementFillNeutralSoft' satisfies Color;
const STAKING_COLOR = 'elementFillBrandBold' satisfies Color;
const UNSTAKING_COLOR = 'elementFillInfoBold' satisfies Color;

type StakingSplitCardProps = {
    networkSymbol: NetworkSymbol;
    availableAmount: string;
    stakingAmount: string;
    /** The share of the coin that is staked, from 0 to 1. */
    stakingRatio: number;
    stakingRate: StakingRateResult;
    earningStatus: StakingEarningStatus | null;
    unstakingAmount: string;
    /** The share of the coin that is unstaking or waiting to be withdrawn, from 0 to 1. */
    unstakingRatio: number;
    onViewAll: () => void;
    'data-testid': string;
};

/** A coin split into what is staked and what is not, with the rate the stake earns. */
export const StakingSplitCard = ({
    networkSymbol,
    availableAmount,
    stakingAmount,
    stakingRatio,
    stakingRate,
    earningStatus,
    unstakingAmount,
    unstakingRatio,
    onViewAll,
    'data-testid': dataTestId,
}: StakingSplitCardProps) => {
    // A stake inside the balance leaves the whole balance spendable, so the rest is unstaked, not
    // the only part available.
    const isStakeInsideBalance = isStakeInsideAccountBalance(networkSymbol);
    const unstakedColor = isStakeInsideBalance ? UNSTAKED_COLOR : AVAILABLE_COLOR;

    // A product without a rate, a testnet, says so once its info is cached.
    const { rate, rateKind, isPending: isRatePending } = stakingRate;
    const isEarning = earningStatus === null || earningStatus === 'earning';

    return (
        <Box flex="1" minWidth={280}>
            <Card paddingType="none" height="100%" data-testid={dataTestId}>
                <Box padding={20}>
                    <Column gap={16} alignItems="stretch">
                        <Row justifyContent="space-between" alignItems="center">
                            <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                                <Translation id="TR_EARN" />
                            </Text>
                            <TextButton
                                size="small"
                                iconRight={ArrowRightIcon}
                                onClick={onViewAll}
                                data-testid={`${dataTestId}/view-all`}
                            >
                                <Translation id="TR_VIEW_ALL" />
                            </TextButton>
                        </Row>
                        <SegmentedBar
                            data-testid={`${dataTestId}/allocation-bar`}
                            segments={[
                                {
                                    value: 1 - stakingRatio - unstakingRatio,
                                    color: unstakedColor,
                                },
                                { value: stakingRatio, color: STAKING_COLOR },
                                { value: unstakingRatio, color: UNSTAKING_COLOR },
                            ]}
                        />
                        <Row
                            justifyContent="space-between"
                            alignItems="center"
                            data-testid={`${dataTestId}/available`}
                        >
                            <Row gap={12} alignItems="center">
                                <StakingSplitLegendSquare color={unstakedColor} />
                                <Text
                                    typographyStyle="body-sm"
                                    intent="neutral"
                                    priority="secondary"
                                >
                                    <Translation
                                        id={
                                            isStakeInsideBalance
                                                ? 'TR_ASSET_DETAIL_UNSTAKED'
                                                : 'TR_STAKE_AVAILABLE'
                                        }
                                    />
                                </Text>
                            </Row>
                            <Text typographyStyle="body-md-strong">
                                <BaseCurrencyValue
                                    amount={availableAmount}
                                    symbol={networkSymbol}
                                />
                            </Text>
                        </Row>
                        <Row
                            justifyContent="space-between"
                            alignItems="center"
                            data-testid={`${dataTestId}/staked`}
                        >
                            <Row gap={12} alignItems="center">
                                <StakingSplitLegendSquare color={STAKING_COLOR} />
                                <Text
                                    typographyStyle="body-sm"
                                    intent="neutral"
                                    priority="secondary"
                                >
                                    <Translation id="TR_STAKE_STAKED" />
                                </Text>
                            </Row>
                            <Row gap={12} alignItems="center">
                                {!isRatePending && rateKind !== null && (
                                    <Text
                                        typographyStyle="body-sm"
                                        intent={isEarning ? 'brand' : 'neutral'}
                                        priority={isEarning ? undefined : 'secondary'}
                                        data-testid={`${dataTestId}/staking-rate`}
                                    >
                                        <StakingRateText
                                            rate={rate}
                                            rateKind={rateKind}
                                            earningStatus={earningStatus}
                                        />
                                    </Text>
                                )}
                                <Text typographyStyle="body-md-strong">
                                    <BaseCurrencyValue
                                        amount={stakingAmount}
                                        symbol={networkSymbol}
                                    />
                                </Text>
                            </Row>
                        </Row>
                        {isPositiveBalance(unstakingAmount) && (
                            <Row
                                justifyContent="space-between"
                                alignItems="center"
                                data-testid={`${dataTestId}/unstaking`}
                            >
                                <Row gap={12} alignItems="center">
                                    <StakingSplitLegendSquare color={UNSTAKING_COLOR} />
                                    <Text
                                        typographyStyle="body-sm"
                                        intent="neutral"
                                        priority="secondary"
                                    >
                                        <Translation id="TR_STAKE_UNSTAKING" />
                                    </Text>
                                </Row>
                                <Text typographyStyle="body-md-strong">
                                    <BaseCurrencyValue
                                        amount={unstakingAmount}
                                        symbol={networkSymbol}
                                    />
                                </Text>
                            </Row>
                        )}
                    </Column>
                </Box>
            </Card>
        </Box>
    );
};
