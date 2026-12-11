import { type ReactNode, useState } from 'react';

import { FormattedCryptoAmount } from '@suite/amount';
import { AssetSymbol } from '@suite/assets';
import { HiddenPlaceholder } from '@suite/discreet-mode';
import { Translation, type TranslationKey } from '@suite/intl';
import { useStakingActivationDays } from '@suite-common/earn';
import {
    type StakingPositionYearlyRewards,
    formatStakingAmount,
    getStakingNextPayoutInDays,
    getStakingPositionDetails,
    getStakingPositionNotice,
    getStakingPositionTotalRewards,
    getStakingPositionYearlyRewards,
    isLifetimeStakingRewardsTotal,
    refreshStakingProductInfoThunk,
    useStakingDaysUntil,
    useStakingPeriods,
    useStakingProductInfo,
    useStakingRate,
} from '@suite-common/earn-staking';
import { useSolanaRewardsTotal } from '@suite-common/earn-staking-api';
import {
    type StakingPosition,
    type StakingProductInfo,
    type StakingProductType,
    type StakingRewardsKind,
    hasUnvaluedLiquidStakingBalance,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import { useFormatters } from '@suite-common/formatters';
import { isApyAvailable, isPositiveBalance } from '@suite-common/wallet-utils';
import { Badge, Icon, Row, Skeleton, Text, TextButton, Tooltip } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { CaretRightIcon, InfoIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';
import { exhaustive } from '@trezor/type-utils';

import { StakingPositionDetailRewards } from './StakingPositionDetailRewards';
import { CardanoVotingDelegationValue } from './cardano/CardanoVotingDelegationValue';
import { useCardanoVotingDelegation } from './cardano/useCardanoVotingDelegation';
import { TronVoteAllocationModal } from './tron/TronVoteAllocationModal/TronVoteAllocationModal';
import { useStakingPositionDetail } from './useStakingPositionDetail';
import { EarnPositionInfoCard } from '../../common/position/EarnPositionInfoCard';
import { EarnStakingRateTooltip } from '../../dashboard/staking/EarnStakingRateTooltip';

type GetYearlyRewardsParams = {
    position: StakingPosition | null;
    productInfo: StakingProductInfo | null;
    isNotEarning: boolean;
};

const getYearlyRewards = ({
    position,
    productInfo,
    isNotEarning,
}: GetYearlyRewardsParams): StakingPositionYearlyRewards | null => {
    if (position === null) {
        return null;
    }

    if (isNotEarning) {
        const zero = stakingAmountSchema.parse('0');

        return { amount: zero, unratedAmount: zero };
    }

    return getStakingPositionYearlyRewards({ position, productInfo });
};

const getProductTooltipId = (type: StakingProductType): TranslationKey | null => {
    switch (type) {
        case 'native':
            return 'TR_EARN_STAKING_DETAIL_PRODUCT_NATIVE_TOOLTIP';
        case 'pooled':
            return 'TR_EARN_STAKING_DETAIL_PRODUCT_POOLED_TOOLTIP';
        case 'liquid':
            return null;
        default:
            return exhaustive(type);
    }
};

const getRestakedTooltipId = (rewardsKind: StakingRewardsKind): TranslationKey | null => {
    switch (rewardsKind) {
        case 'compounded':
            return 'TR_EARN_STAKING_DETAIL_TOTAL_REWARDS_TOOLTIP';
        case 'expected':
            return 'TR_EARN_STAKING_DETAIL_TOTAL_REWARDS_SOLANA_TOOLTIP';
        case 'claimable':
            return null;
        default:
            return exhaustive(rewardsKind);
    }
};

type UnavailableValueProps = {
    onRetry?: () => void;
    retryTestId?: string;
};

const UnavailableValue = ({ onRetry, retryTestId }: UnavailableValueProps) => (
    <Row gap={8} alignItems="center">
        <Text typographyStyle="body-sm">
            <Translation id="TR_EARN_N_A" />
        </Text>

        {onRetry && (
            <TextButton type="button" size="small" onClick={onRetry} data-testid={retryTestId}>
                <Translation id="TR_TRY_AGAIN" />
            </TextButton>
        )}
    </Row>
);

export const StakingPositionDetailInfoCard = () => {
    const { PercentageFormatter } = useFormatters();
    const { dispatch } = useServices(injectDispatch);

    const { account, descriptor, position, provider } = useStakingPositionDetail();
    const {
        productInfo,
        isPending: isProductInfoPending,
        isError: isProductInfoFailed,
    } = useStakingProductInfo(descriptor.id);

    const [isVoteAllocationModalOpen, setIsVoteAllocationModalOpen] = useState(false);

    const tronStakingDetails = getStakingPositionDetails(position, 'tron-staking');
    const isLido = descriptor.providerId === 'lido';

    const isCardano = descriptor.networkType === 'cardano';

    const votingDelegation = useCardanoVotingDelegation();

    const votedTargets = position?.targets ?? [];

    const { rate: productRate, rateKind } = useStakingRate({
        productId: descriptor.id,
        accountKey: account.key,
    });

    // A retired provider pays nothing and a stake key without a pool delegates nowhere, so either
    // earns at a zero rate, as legacy said.
    const noticeKind =
        position === null
            ? null
            : getStakingPositionNotice({ accountKey: account.key, descriptor, position })?.kind;
    const isNotEarning = noticeKind === 'outdated-provider' || noticeKind === 'no-stake-pool';
    const rate = isNotEarning ? 0 : productRate;

    const yearlyRewards = getYearlyRewards({ position, productInfo, isNotEarning });

    const getRateValue = (): ReactNode => {
        // A provider that pays nothing has an exact rate, which the kind still names.
        if (isNotEarning) {
            const percent = <PercentageFormatter value={0} withSymbol={true} />;

            return (
                <Text
                    typographyStyle="body-sm"
                    data-testid="@earn/staking-position/rate-not-earning"
                >
                    {rateKind === null ? (
                        percent
                    ) : (
                        <Translation
                            id={
                                rateKind === 'apy'
                                    ? 'TR_EARN_STAKING_DETAIL_APY'
                                    : 'TR_EARN_STAKING_DETAIL_APR'
                            }
                            values={{ percent }}
                        />
                    )}
                </Text>
            );
        }

        if (isProductInfoPending) {
            return <Skeleton width={80} height={20} animate />;
        }

        if (!isApyAvailable(rate)) {
            return (
                <UnavailableValue
                    onRetry={
                        productInfo === null && isProductInfoFailed
                            ? () => dispatch(refreshStakingProductInfoThunk())
                            : undefined
                    }
                    retryTestId="@earn/staking-position/rate/retry"
                />
            );
        }

        return (
            <EarnStakingRateTooltip
                networkSymbol={account.symbol}
                rate={rate}
                rateKind={rateKind}
                typographyStyle="body-sm"
                dataTestId="@earn/staking-position/rate"
                withRateKind
            />
        );
    };

    const unratedAmount =
        yearlyRewards === null
            ? null
            : formatStakingAmount({
                  amount: yearlyRewards.unratedAmount,
                  networkSymbol: account.symbol,
              });

    const getYearlyRewardsValue = (): ReactNode => {
        const rewards = (
            <StakingPositionDetailRewards
                networkSymbol={account.symbol}
                amount={yearlyRewards?.amount ?? null}
                isLoading={!isNotEarning && isProductInfoPending}
                data-testid="@earn/staking-position/yearly-rewards"
            />
        );

        if (unratedAmount === null || !isPositiveBalance(unratedAmount)) {
            return rewards;
        }

        return (
            <Tooltip
                hasIcon
                content={
                    <Translation
                        id="TR_EARN_STAKING_DETAIL_YEARLY_REWARDS_EXCLUDES_UNRATED"
                        values={{
                            amount: <HiddenPlaceholder value={unratedAmount} />,
                            symbol: <AssetSymbol networkSymbol={account.symbol} />,
                        }}
                    />
                }
            >
                {rewards}
            </Tooltip>
        );
    };

    const restakedTooltipId = getRestakedTooltipId(descriptor.rewardsKind);

    const lifetimeRewards = useSolanaRewardsTotal(account, {
        enabled: position !== null && isLifetimeStakingRewardsTotal(descriptor),
    });

    const totalRewards =
        position === null
            ? null
            : getStakingPositionTotalRewards({
                  descriptor,
                  position,
                  lifetimeRewards: {
                      amount: lifetimeRewards.data,
                      isLoading: lifetimeRewards.isLoading,
                  },
              });

    const isTotalRewardsLoading = totalRewards?.kind === 'loading';

    const isTotalRewardsFailed =
        totalRewards?.kind === 'unavailable' &&
        isLifetimeStakingRewardsTotal(descriptor) &&
        lifetimeRewards.isError;
    const totalRewardsAmount =
        totalRewards !== null && 'amount' in totalRewards ? totalRewards.amount : null;

    const { nextRewardAt, rewardPeriodDays } = useStakingPeriods(descriptor.id);

    const productTooltipId = getProductTooltipId(descriptor.type);

    const nextRewardInDays = useStakingDaysUntil(nextRewardAt);
    const daysUntilActivation = useStakingActivationDays(account.key, descriptor.id);

    const nextPayoutInDays = getStakingNextPayoutInDays({
        nextRewardInDays,
        daysUntilActivation,
        rewardPeriodDays,
        hasStake: position !== null && isPositiveBalance(position.balances.staked),
    });

    return (
        <>
            <EarnPositionInfoCard
                rows={[
                    {
                        key: 'apy',
                        label: <Translation id="TR_EARN_STAKING_DETAIL_RATE" />,
                        value: getRateValue(),
                    },
                    {
                        key: 'estimated-yearly-rewards',
                        isHidden: position === null,
                        label: <Translation id="TR_EARN_STAKING_DETAIL_ESTIMATED_YEARLY_REWARDS" />,
                        value: getYearlyRewardsValue(),
                    },
                    {
                        key: 'total-rewards',
                        isHidden:
                            totalRewards === null ||
                            (totalRewards.kind === 'unavailable' && !isTotalRewardsFailed) ||
                            descriptor.rewardsKind === 'claimable' ||
                            isCardano,
                        label: (
                            <Row alignItems="center" gap={8}>
                                <Translation id="TR_EARN_STAKING_DETAIL_TOTAL_REWARDS" />

                                {restakedTooltipId !== null && (
                                    <Tooltip content={<Translation id={restakedTooltipId} />}>
                                        <Badge
                                            intent="brand"
                                            iconRight={InfoIcon}
                                            size="small"
                                            data-testid="@earn/staking-position/restaked-badge"
                                        >
                                            <Translation id="TR_STAKE_RESTAKED_BADGE" />
                                        </Badge>
                                    </Tooltip>
                                )}
                            </Row>
                        ),
                        value: isTotalRewardsFailed ? (
                            <UnavailableValue
                                onRetry={() => lifetimeRewards.refetch()}
                                retryTestId="@earn/staking-position/total-rewards/retry"
                            />
                        ) : (
                            <StakingPositionDetailRewards
                                networkSymbol={account.symbol}
                                amount={totalRewardsAmount}
                                isLoading={isTotalRewardsLoading}
                                data-testid="@earn/staking-position/total-rewards"
                            />
                        ),
                    },
                    {
                        key: 'reward-accrual',
                        isHidden: !isLido,
                        label: (
                            <Tooltip
                                hasIcon
                                content={
                                    <Translation id="TR_EARN_LIDO_DETAIL_REWARD_ACCRUAL_TOOLTIP" />
                                }
                            >
                                <Translation id="TR_EARN_LIDO_DETAIL_REWARD_ACCRUAL" />
                            </Tooltip>
                        ),
                        value: <Translation id="TR_EARN_LIDO_DETAIL_REWARD_ACCRUAL_VALUE" />,
                    },
                    {
                        key: 'liquid-token-value',
                        isHidden:
                            !isLido ||
                            position === null ||
                            hasUnvaluedLiquidStakingBalance(position),
                        label: (
                            <Tooltip
                                hasIcon
                                content={
                                    <Translation
                                        id="TR_EARN_LIDO_REPRESENTS_TOOLTIP"
                                        values={{
                                            displaySymbol: (
                                                <AssetSymbol networkSymbol={account.symbol} />
                                            ),
                                        }}
                                    />
                                }
                            >
                                <Translation id="TR_EARN_LIDO_DETAIL_REPRESENTS" />
                            </Tooltip>
                        ),
                        value: position !== null && (
                            <FormattedCryptoAmount
                                value={formatStakingAmount({
                                    amount: position.balances.staked,
                                    networkSymbol: account.symbol,
                                })}
                                networkSymbol={account.symbol}
                                isCompact
                            />
                        ),
                    },
                    {
                        key: 'next-reward-payout',
                        isHidden: position === null || nextRewardInDays === null,
                        label: <Translation id="TR_EARN_STAKING_DETAIL_NEXT_REWARD_PAYOUT" />,
                        value:
                            nextPayoutInDays === null ? (
                                <Translation id="TR_EARN_N_A" />
                            ) : (
                                <Translation
                                    id="TR_STAKE_DAYS"
                                    values={{ count: nextPayoutInDays }}
                                />
                            ),
                    },
                    {
                        key: 'reward-cycle',
                        isHidden: rewardPeriodDays === null,
                        label: <Translation id="TR_EARN_STAKING_DETAIL_REWARD_CYCLE" />,
                        value: rewardPeriodDays !== null && (
                            <Translation id="TR_STAKE_DAYS" values={{ count: rewardPeriodDays }} />
                        ),
                    },
                    {
                        key: 'provider',
                        isHidden: provider?.name === undefined,
                        label: <Translation id="TR_EARN_STAKING_DETAIL_PROVIDER" />,
                        value: provider?.name,
                    },
                    {
                        key: 'representatives',
                        isHidden: tronStakingDetails === null || votedTargets.length === 0,
                        onClick: () => setIsVoteAllocationModalOpen(true),
                        label: <Translation id="TR_EARN_STAKING_DETAIL_TRON_REPRESENTATIVES" />,
                        value: (
                            <Row alignItems="center" gap={8}>
                                <Text typographyStyle="body-sm">
                                    {/* A representative outside the offered ones has no name. */}
                                    {votedTargets.length === 1 ? (
                                        (votedTargets[0]?.name ?? votedTargets[0]?.address)
                                    ) : (
                                        <Translation
                                            id="TR_EARN_STAKING_DETAIL_TRON_REPRESENTATIVES_SELECTED"
                                            values={{ count: votedTargets.length }}
                                        />
                                    )}
                                </Text>

                                <Icon
                                    as={CaretRightIcon}
                                    size={20}
                                    intent="neutral"
                                    priority="secondary"
                                />
                            </Row>
                        ),
                    },
                    {
                        key: 'product',
                        label: <Translation id="TR_EARN_STAKING_DETAIL_PRODUCT" />,
                        value:
                            productTooltipId === null ? (
                                descriptor.name
                            ) : (
                                <Tooltip
                                    hasIcon
                                    content={
                                        <Translation
                                            id={productTooltipId}
                                            values={{
                                                symbol: (
                                                    <AssetSymbol networkSymbol={account.symbol} />
                                                ),
                                            }}
                                        />
                                    }
                                >
                                    {descriptor.name}
                                </Tooltip>
                            ),
                    },
                    {
                        key: 'voting-delegation',
                        isHidden: position === null || !isCardano,
                        onClick: votingDelegation.isChangeAvailable
                            ? votingDelegation.openChangeDelegateModal
                            : undefined,
                        label: <Translation id="TR_EARN_STAKING_DETAIL_VOTING_DELEGATION" />,
                        value: (
                            <CardanoVotingDelegationValue
                                voteDelegation={votingDelegation.voteDelegation}
                                isChangeAvailable={votingDelegation.isChangeAvailable}
                                votingMessageContent={votingDelegation.votingMessageContent}
                            />
                        ),
                    },
                ]}
            />

            {isVoteAllocationModalOpen && (
                <TronVoteAllocationModal onClose={() => setIsVoteAllocationModalOpen(false)} />
            )}
        </>
    );
};
