import { AssetSymbol } from '@suite/assets';
import { Translation } from '@suite/intl';
import { useStakingRate } from '@suite-common/earn-staking';
import { Button, Card, Column, Divider, Text, Tooltip } from '@trezor/components';
import { ArrowsClockwiseIcon, LockIcon, ShieldCheckIcon } from '@trezor/icons';

import { useFormatApy } from '#src/hooks/earn/useFormatApy';
import { useTronFirmwareUpgradeModal } from '#src/hooks/earn/useTronFirmwareUpgradeModal';

import { StakingPositionDetailBuyButton } from './StakingPositionDetailBuyButton';
import { StakingPositionDetailEarnMore } from './StakingPositionDetailEarnMore';
import { StakingPositionDetailPromoFeature } from './StakingPositionDetailPromoFeature';
import { useStakedElsewhere } from './useStakedElsewhere';
import { useStakingPositionDetail } from './useStakingPositionDetail';
import { useStakingPositionEarnMore } from './useStakingPositionEarnMore';
import { useStakingPositionStake } from './useStakingPositionStake';

// An account that stakes only outside of Suite has no balance to show here, so the page offers
// the product in place of the balance card.
export const StakingPositionDetailStakedElsewhereCard = () => {
    const { account, descriptor } = useStakingPositionDetail();
    const { isOnlyStakedElsewhere } = useStakedElsewhere();
    const { isShown: isEarnMoreShown } = useStakingPositionEarnMore();

    const formatApyValue = useFormatApy();
    const { rate, rateKind } = useStakingRate({ productId: descriptor.id });

    const { openFirmwareModal, firmwareModal } = useTronFirmwareUpgradeModal();
    const { isStakeDisabled, stakeTooltipContent, onStakeClick, isBuyOffered, onBuyClick } =
        useStakingPositionStake({ openFirmwareModal });

    if (!isOnlyStakedElsewhere) {
        return null;
    }

    return (
        <>
            {firmwareModal}

            <Card paddingType="none" data-testid="@earn/staking-position/staked-elsewhere-card">
                <Column width="100%" gap={16} padding={20} alignItems="flex-start">
                    <Column gap={8}>
                        <Text typographyStyle="headline-md">
                            {rate === null ? (
                                <Translation id="TR_EARN_STAKING_DETAIL_PROMO_TITLE_WITHOUT_RATE" />
                            ) : (
                                <Translation
                                    id="TR_EARN_STAKING_DETAIL_PROMO_TITLE"
                                    values={{
                                        rate:
                                            rateKind === 'apr' ? (
                                                <Translation
                                                    id="TR_EARN_YIELD_BADGE_RATE_APR"
                                                    values={{ apr: formatApyValue(rate) }}
                                                />
                                            ) : (
                                                <Translation
                                                    id="TR_EARN_YIELD_BADGE_RATE"
                                                    values={{ apy: formatApyValue(rate) }}
                                                />
                                            ),
                                    }}
                                />
                            )}
                        </Text>

                        <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                            <Translation
                                id="TR_EARN_STAKING_DETAIL_PROMO_STAKED_ELSEWHERE_TEXT"
                                values={{
                                    displaySymbol: <AssetSymbol networkSymbol={account.symbol} />,
                                }}
                            />
                        </Text>
                    </Column>

                    <Column gap={12}>
                        <StakingPositionDetailPromoFeature
                            icon={ShieldCheckIcon}
                            translationId="TR_EARN_STAKING_DETAIL_PROMO_FEATURE_SECURITY"
                        />
                        <StakingPositionDetailPromoFeature
                            icon={LockIcon}
                            translationId="TR_EARN_STAKING_DETAIL_PROMO_FEATURE_LOCKED"
                        />
                        <StakingPositionDetailPromoFeature
                            icon={ArrowsClockwiseIcon}
                            translationId="TR_EARN_STAKING_DETAIL_PROMO_FEATURE_COMPOUND"
                        />
                    </Column>

                    {isBuyOffered ? (
                        <StakingPositionDetailBuyButton onClick={onBuyClick} />
                    ) : (
                        <Tooltip content={stakeTooltipContent}>
                            <Button
                                intent="brand"
                                priority="primary"
                                size="large"
                                minWidth={160}
                                onClick={onStakeClick}
                                isDisabled={isStakeDisabled}
                                data-testid="@earn/staking-position/stake-button"
                            >
                                <Translation id="TR_STAKE_STAKE" />
                            </Button>
                        </Tooltip>
                    )}
                </Column>

                {isEarnMoreShown && (
                    <>
                        <Divider margin={0} />
                        <StakingPositionDetailEarnMore />
                    </>
                )}
            </Card>
        </>
    );
};
