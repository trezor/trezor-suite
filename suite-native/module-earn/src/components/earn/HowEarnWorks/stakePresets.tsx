import { getNetworkType } from '@suite-common/wallet-config';
import { isApyAvailable } from '@suite-common/wallet-utils';
import { AssetSymbol } from '@suite-native/assets';
import { useFormattedEarnRate } from '@suite-native/earn';
import { Translation } from '@suite-native/intl';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { SOLANA_EPOCH_DAYS } from '@trezor/network-solana/constants';

import { type HowEarnWorksScreenPreset } from './types';
import { ApyDottedUnderline } from '../ApyDottedUnderline';

interface UseHowStakeWorksPresetProps {
    symbol: NetworkSymbol;
    entryPeriodInDays: number | null;
    unstakingPeriodInDays: number | null;
    apy: number | null;
    onRatePress?: () => void;
}

export const useHowStakeWorksPreset = ({
    symbol,
    entryPeriodInDays,
    unstakingPeriodInDays,
    apy,
    onRatePress,
}: UseHowStakeWorksPresetProps): HowEarnWorksScreenPreset => {
    const apyFormatted = useFormattedEarnRate(apy);

    const isSolana = getNetworkType(symbol) === 'solana';

    const entryPeriodDescriptionId =
        entryPeriodInDays !== null
            ? 'earn.howStakeWorksScreen.stakingTimeline.second.description'
            : 'earn.notAvailable';
    const stakingRewardsTitleId = isSolana
        ? 'earn.howStakeWorksScreen.stakingTimeline.third.titleSolana'
        : 'earn.howStakeWorksScreen.stakingTimeline.third.titleEthereum';
    const hasApy = isApyAvailable(apy);
    const stakingRewardsDescriptionId = hasApy ? 'earn.apyPercentage' : 'earn.notAvailableShort';
    const hasUnstakingPeriod = unstakingPeriodInDays !== null;
    const unstakingPeriodDescriptionId = hasUnstakingPeriod
        ? 'earn.howStakeWorksScreen.unstakeTimeline.second.description'
        : 'earn.notAvailable';

    return {
        benefitItems: [
            {
                id: 'stake-benefit-rewards',
                icon: 'piggyBank',
                title: hasApy ? (
                    <Translation
                        id="earn.howStakeWorksScreen.benefits.first.title"
                        values={{ apy: apyFormatted }}
                    />
                ) : (
                    <Translation id="earn.automaticCompounding" />
                ),
                description: (
                    <Translation id="earn.howStakeWorksScreen.benefits.first.description" />
                ),
            },
            {
                id: 'stake-benefit-compound',
                icon: 'trendUp',
                title: (
                    <Translation
                        id="earn.howStakeWorksScreen.benefits.second.title"
                        values={{
                            displaySymbol: (
                                <AssetSymbol networkSymbol={symbol} variant="body-md-strong" />
                            ),
                        }}
                    />
                ),
                description: (
                    <Translation id="earn.howStakeWorksScreen.benefits.second.description" />
                ),
            },
            {
                id: 'stake-benefit-growth',
                icon: 'clock',
                title: hasUnstakingPeriod ? (
                    <Translation
                        id="earn.howStakeWorksScreen.benefits.third.title"
                        values={{ days: unstakingPeriodInDays }}
                    />
                ) : (
                    <Translation id="earn.howStakeWorksScreen.benefits.third.titleWithoutDays" />
                ),
                description: hasUnstakingPeriod ? (
                    <Translation
                        id="earn.howStakeWorksScreen.benefits.third.unstakingDescription"
                        values={{ days: unstakingPeriodInDays }}
                    />
                ) : (
                    <Translation id="earn.howStakeWorksScreen.benefits.third.descriptionWithoutDays" />
                ),
            },
        ],
        timelineSections: [
            {
                id: 'staking',
                title: <Translation id="earn.staking" />,
                iconName: 'arrowUpRight',
                items: [
                    {
                        id: 'staking.first',
                        title: <Translation id="earn.signTransaction" />,
                        description: <Translation id="earn.networkFee" />,
                    },
                    {
                        id: 'staking.second',
                        title: <Translation id="earn.stakingActivation" />,
                        description: (
                            <Translation
                                id={entryPeriodDescriptionId}
                                values={{ entryPeriod: entryPeriodInDays }}
                            />
                        ),
                    },
                    {
                        id: 'staking.third',
                        title: (
                            <Translation
                                id={stakingRewardsTitleId}
                                values={{ days: SOLANA_EPOCH_DAYS }}
                            />
                        ),
                        description: (
                            <Translation
                                id={stakingRewardsDescriptionId}
                                values={{ apy: apyFormatted }}
                            />
                        ),
                        renderDescription: onRatePress
                            ? description => (
                                  <ApyDottedUnderline onPress={onRatePress}>
                                      {description}
                                  </ApyDottedUnderline>
                              )
                            : undefined,
                    },
                ],
            },
            {
                id: 'unstake',
                title: <Translation id="earn.howStakeWorksScreen.unstakeTimelineTitle" />,
                iconName: 'arrowDownLeft',
                items: [
                    {
                        id: 'unstake.first',
                        title: <Translation id="earn.signTransaction" />,
                        description: <Translation id="earn.networkFee" />,
                    },
                    {
                        id: 'unstake.second',
                        title: <Translation id="earn.stakingDeactivation" />,
                        description: (
                            <Translation
                                id={unstakingPeriodDescriptionId}
                                values={{ unstakingPeriod: unstakingPeriodInDays }}
                            />
                        ),
                    },
                    {
                        id: 'unstake.third',
                        title: (
                            <Translation
                                id="earn.howStakeWorksScreen.unstakeTimeline.third.title"
                                values={{
                                    symbol: (
                                        <AssetSymbol
                                            networkSymbol={symbol}
                                            variant="body-sm-strong"
                                        />
                                    ),
                                }}
                            />
                        ),
                        description: <Translation id="earn.networkFee" />,
                    },
                    {
                        id: 'unstake.fourth',
                        title: (
                            <Translation
                                id="earn.receiveInAccount"
                                values={{
                                    symbol: (
                                        <AssetSymbol
                                            networkSymbol={symbol}
                                            variant="body-sm-strong"
                                        />
                                    ),
                                }}
                            />
                        ),
                        description: <Translation id="earn.instantly" />,
                    },
                ],
            },
        ],
    };
};
