import styled from 'styled-components';

import { injectDesktopAnalytics } from '@suite/analytics';
import { HiddenPlaceholder } from '@suite/discreet-mode';
import { Translation } from '@suite/intl';
import { events } from '@suite-common/analytics';
import { useFormatters } from '@suite-common/formatters';
import { type DeviceKey } from '@suite-common/suite-types';
import { selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { Banner, Row, Skeleton, Text, Tooltip } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { HandCoinsIcon, InfoIcon } from '@trezor/icons';

import { useSelector } from '#src/hooks/suite/useSelector';

import { EarnYieldClaimRewardsBannerAccountsTooltip } from './EarnYieldClaimRewardsBannerAccountsTooltip';
import { EarnYieldClaimRewardsBannerTokensTooltip } from './EarnYieldClaimRewardsBannerTokensTooltip';
import { useYieldClaimRewardsData } from './hooks/useYieldClaimRewardsData';
import { type useMerklRewards } from '../../yield/claim/hooks/useMerklRewards';

const Summary = styled.span`
    color: ${({ theme }) => theme.contentSecondary};

    > span {
        display: inline-flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 4px;
    }
`;

type EarnYieldClaimRewardsBannerProps = {
    deviceKey: DeviceKey | undefined;
    rewards: ReturnType<typeof useMerklRewards>['merklRewardsQuery'];
    isFiatRateLoading?: boolean;
    isClaimDisabled?: boolean;
    claimDisabledTooltip?: React.ReactNode;
    onClaim?: () => void;
};

export const EarnYieldClaimRewardsBanner = ({
    deviceKey,
    rewards,
    isFiatRateLoading,
    isClaimDisabled,
    claimDisabledTooltip,
    onClaim,
}: EarnYieldClaimRewardsBannerProps) => {
    const { analytics } = useServices(injectDesktopAnalytics);
    const { BaseCurrencyAmountFormatter } = useFormatters();

    const isDiscoveryRunning = useSelector(state => selectHasRunningDiscovery(state, deviceKey));

    const { value, currency } = rewards.data.totalRewardsToClaim;
    const { isLoading } = rewards;

    const { accountRewards, tokenRewards } = useYieldClaimRewardsData({ rewards });
    const areRewardsLoading = isLoading || isFiatRateLoading || isDiscoveryRunning;
    const amountContent = (
        <HiddenPlaceholder>
            <Text
                typographyStyle="body-md-strong"
                intent="neutral"
                priority="primary"
                data-testid="@earn/dashboard/claim-rewards-amount"
            >
                {!isClaimDisabled && '≈ '}
                <BaseCurrencyAmountFormatter value={value} currency={currency} />
            </Text>
        </HiddenPlaceholder>
    );

    const handleOnClaim = () => {
        analytics.report({
            type: events.yieldNavigateEvent.name,
            payload: {
                action: 'continue',
                from: 'earn-dashboard',
                to: 'claim-select-account-modal',
            },
        });

        onClaim?.();
    };

    return (
        <Banner
            intent="neutral"
            icon={HandCoinsIcon}
            isIconVerticallyCentered
            contentGap={8}
            title={
                <Text intent="neutral" priority="secondary">
                    <Translation id="TR_EARN_CLAIM_REWARDS_LABEL" />
                </Text>
            }
            description={
                areRewardsLoading ? (
                    <Skeleton width={140} height={20} animate />
                ) : (
                    <Row gap={8} alignItems="center" flexWrap="wrap">
                        {tokenRewards.length === 0 ? (
                            amountContent
                        ) : (
                            <Summary>
                                {accountRewards.length > 1 ? (
                                    <Translation
                                        id="TR_EARN_CLAIM_REWARDS_SUMMARY_WITH_ACCOUNTS"
                                        values={{
                                            amount: amountContent,
                                            tokensCount: tokenRewards.length,
                                            tokens: (
                                                <EarnYieldClaimRewardsBannerTokensTooltip
                                                    rewards={tokenRewards}
                                                    currency={currency}
                                                />
                                            ),
                                            accounts: (
                                                <EarnYieldClaimRewardsBannerAccountsTooltip
                                                    rewards={accountRewards}
                                                    currency={currency}
                                                />
                                            ),
                                            text: chunks => (
                                                <Text intent="neutral" priority="secondary">
                                                    {chunks}
                                                </Text>
                                            ),
                                        }}
                                    />
                                ) : (
                                    <Translation
                                        id="TR_EARN_CLAIM_REWARDS_SUMMARY"
                                        values={{
                                            amount: amountContent,
                                            tokensCount: tokenRewards.length,
                                            tokens: (
                                                <EarnYieldClaimRewardsBannerTokensTooltip
                                                    rewards={tokenRewards}
                                                    currency={currency}
                                                />
                                            ),
                                            text: chunks => (
                                                <Text intent="neutral" priority="secondary">
                                                    {chunks}
                                                </Text>
                                            ),
                                        }}
                                    />
                                )}
                            </Summary>
                        )}
                    </Row>
                )
            }
            rightContent={
                <Tooltip content={claimDisabledTooltip}>
                    <Banner.Button
                        isDisabled={isClaimDisabled || isDiscoveryRunning}
                        iconLeft={claimDisabledTooltip ? InfoIcon : undefined}
                        onClick={handleOnClaim}
                        data-testid="@earn/dashboard/claim-rewards-button"
                    >
                        <Translation id="TR_EARN_CLAIM_REWARDS_BUTTON" />
                    </Banner.Button>
                </Tooltip>
            }
        />
    );
};
