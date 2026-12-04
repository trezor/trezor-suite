import { type ReactNode, useState } from 'react';

import { AssetSymbol } from '@suite/assets';
import { Translation, type TranslationKey } from '@suite/intl';
import { useStakingActivationDays } from '@suite-common/earn';
import {
    formatStakingAmount,
    getStakingNextPayoutInDays,
    getStakingPositionDetails,
    getStakingPositionNotice,
    getStakingPositionTotalRewards,
    getStakingPositionYearlyRewards,
    useStakingDaysUntil,
    useStakingPeriods,
    useStakingProductTargets,
    useStakingRate,
} from '@suite-common/earn-staking';
import { useSolanaRewardsTotal } from '@suite-common/earn-staking-api';
import { type StakingAmount, type StakingProductType } from '@suite-common/earn-staking-common';
import { useFormatters } from '@suite-common/formatters';
import { type NetworkSymbol } from '@suite-common/wallet-config';
import { selectFiatFromCryptoValue } from '@suite-common/wallet-core';
import { isApyAvailable, isPositiveBalance } from '@suite-common/wallet-utils';
import { Icon, Row, Skeleton, Text, Tooltip } from '@trezor/components';
import { ArrowsClockwiseIcon, CaretRightIcon } from '@trezor/icons';
import { exhaustive } from '@trezor/type-utils';

import { useSelector } from '#src/hooks/suite/useSelector';

import { StakingPositionAmount } from './StakingPositionAmount';
import { CardanoVotingDelegationValue } from './cardano/CardanoVotingDelegationValue';
import { useCardanoVotingDelegation } from './cardano/useCardanoVotingDelegation';
import { TronVoteAllocationModal } from './tron/TronVoteAllocationModal/TronVoteAllocationModal';
import { useStakingPositionDetail } from './useStakingPositionDetail';
import { EarnPositionInfoCard } from '../../common/position/EarnPositionInfoCard';
import { EarnStakingRateTooltip } from '../../dashboard/staking/EarnStakingRateTooltip';

// What holding the stake in a product of the type means for the user's keys; a liquid product is
// not offered yet and says nothing.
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

type StakingRewardsProps = {
    networkSymbol: NetworkSymbol;
    amount: StakingAmount | null;
    isLoading?: boolean;
    'data-testid': string;
};

const StakingRewards = ({
    networkSymbol,
    amount,
    isLoading = false,
    'data-testid': dataTestId,
}: StakingRewardsProps) => {
    const rewards = amount
        ? formatStakingAmount({
              amount,
              networkSymbol,
          })
        : null;

    const fiatAmount = useSelector(state =>
        selectFiatFromCryptoValue(state, rewards ?? '0', networkSymbol),
    );

    if (isLoading) {
        return <Skeleton width={80} height={20} animate />;
    }

    if (rewards === null) {
        return <Translation id="TR_EARN_N_A" />;
    }

    return (
        <StakingPositionAmount
            cryptoAmount={rewards}
            fiatAmount={fiatAmount}
            symbol={networkSymbol}
            data-testid={dataTestId}
        />
    );
};

export const StakingPositionDetailInfoCard = () => {
    const { PercentageFormatter } = useFormatters();

    const { account, descriptor, position, provider } = useStakingPositionDetail();

    const [isVoteAllocationModalOpen, setIsVoteAllocationModalOpen] = useState(false);

    const tronStakingDetails = getStakingPositionDetails(position, 'tron-staking');

    const isCardano = descriptor.networkType === 'cardano';
    const isTron = descriptor.networkType === 'tron';

    const votingDelegation = useCardanoVotingDelegation();

    const productTargets = useStakingProductTargets(descriptor.id);

    const votedTargets =
        position?.targets.map(target => ({
            ...target, // address, providerId, name?, amount
            info: productTargets.find(({ address }) => address === target.address), // rate, saturation
        })) ?? [];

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

    const yearlyRewards =
        position === null ? null : getStakingPositionYearlyRewards({ position, rate });

    const getRateValue = (): ReactNode => {
        if (isNotEarning) {
            return (
                <Text
                    typographyStyle="body-sm"
                    data-testid="@earn/staking-position/rate-not-earning"
                >
                    <PercentageFormatter value={0} withSymbol={true} />
                </Text>
            );
        }

        if (!isApyAvailable(rate)) {
            return (
                <Text typographyStyle="body-sm">
                    <Translation id="TR_EARN_NOT_AVAILABLE" />
                </Text>
            );
        }

        return (
            <EarnStakingRateTooltip
                networkSymbol={account.symbol}
                rate={rate}
                rateKind={rateKind}
                typographyStyle="body-sm"
            />
        );
    };

    const lifetimeRewards = useSolanaRewardsTotal(account);
    const isLifetimeRewardsTotal =
        descriptor.rewardsKind === 'expected' && descriptor.isCountedInAccountTotals;
    const isTotalRewardsLoading = isLifetimeRewardsTotal && lifetimeRewards.isLoading;

    const totalRewards =
        position === null
            ? null
            : getStakingPositionTotalRewards({
                  descriptor,
                  position,
                  lifetimeRewards: lifetimeRewards.data,
              });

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
                        // An APY restakes the rewards and an APR does not, which the tooltip tells.
                        label: (
                            <Tooltip
                                hasIcon
                                content={
                                    <Translation
                                        id={
                                            rateKind === 'apy'
                                                ? 'TR_EARN_STAKING_DETAIL_APY_TOOLTIP'
                                                : 'TR_EARN_STAKING_DETAIL_APR_TOOLTIP'
                                        }
                                    />
                                }
                            >
                                <Translation
                                    id={
                                        rateKind === 'apy'
                                            ? 'TR_EARN_STAKING_DETAIL_APY'
                                            : 'TR_EARN_STAKING_DETAIL_APR'
                                    }
                                />
                            </Tooltip>
                        ),
                        value: getRateValue(),
                    },
                    {
                        key: 'estimated-yearly-rewards',
                        isHidden: position === null,
                        label: <Translation id="TR_EARN_STAKING_DETAIL_ESTIMATED_YEARLY_REWARDS" />,
                        value: (
                            <StakingRewards
                                networkSymbol={account.symbol}
                                amount={yearlyRewards}
                                data-testid="@earn/staking-position/yearly-rewards"
                            />
                        ),
                    },
                    {
                        key: 'total-rewards',
                        isHidden:
                            position === null ||
                            (totalRewards === null && !isTotalRewardsLoading) ||
                            isTron,
                        label: (
                            <Tooltip
                                content={
                                    <Translation id="TR_EARN_STAKING_DETAIL_TOTAL_REWARDS_TOOLTIP" />
                                }
                            >
                                <Row alignItems="center" gap={4}>
                                    <Translation id="TR_EARN_STAKING_DETAIL_TOTAL_REWARDS" />

                                    <Icon
                                        as={ArrowsClockwiseIcon}
                                        size={16}
                                        intent="neutral"
                                        priority="secondary"
                                    />
                                </Row>
                            </Tooltip>
                        ),
                        value: (
                            <StakingRewards
                                networkSymbol={account.symbol}
                                amount={totalRewards}
                                isLoading={isTotalRewardsLoading}
                                data-testid="@earn/staking-position/total-rewards"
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
                        value:
                            rewardPeriodDays === null ? (
                                <Translation id="TR_EARN_N_A" />
                            ) : (
                                <Translation
                                    id="TR_STAKE_DAYS"
                                    values={{ count: rewardPeriodDays }}
                                />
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
                                vote={votingDelegation.vote}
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
