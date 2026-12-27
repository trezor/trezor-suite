import { useMemo } from 'react';

import { isApyAvailable } from '@suite-common/wallet-utils';
import { type YieldRateLabelType, useFormattedEarnRate } from '@suite-native/earn';
import { Translation, type TxKeyPath } from '@suite-native/intl';

import { type HowEarnWorksBenefitItem } from './HowEarnWorksBenefitsSection';
import { type HowEarnWorksScreenPreset, type HowEarnWorksTimelineSectionPreset } from './types';
import { ApyDottedUnderline } from '../ApyDottedUnderline';

const rateTranslationIds: Record<YieldRateLabelType, TxKeyPath> = {
    apy: 'earn.apyPercentage',
    apr: 'earn.aprPercentage',
    rate: 'earn.yieldRateBadge.rate',
};

type UseHowYieldWorksPresetProps = {
    tokenSymbol: string;
    vaultTokenSymbol: string;
    apy: number | null;
    rateLabelType: YieldRateLabelType;
    onApyPress: () => void;
    bonusRewardTokenSymbol?: string | null;
    wrappedNativeSymbol: string | null;
};

export const useHowYieldWorksPreset = ({
    tokenSymbol,
    vaultTokenSymbol,
    apy,
    rateLabelType,
    onApyPress,
    bonusRewardTokenSymbol,
    wrappedNativeSymbol,
}: UseHowYieldWorksPresetProps): HowEarnWorksScreenPreset => {
    const formattedApy = useFormattedEarnRate(apy);

    const benefitItems: HowEarnWorksBenefitItem[] = useMemo(() => {
        if (wrappedNativeSymbol !== null) {
            return [
                {
                    id: 'yield-benefit-lock',
                    icon: 'coins',
                    title: (
                        <Translation
                            id="earn.howYieldWorksScreen.benefits.wrappedNativeVault.first.title"
                            values={{ nativeSymbol: wrappedNativeSymbol }}
                        />
                    ),
                    description: (
                        <Translation
                            id="earn.howYieldWorksScreen.benefits.wrappedNativeVault.first.description"
                            values={{ nativeSymbol: wrappedNativeSymbol }}
                        />
                    ),
                },
                {
                    id: 'yield-benefit-rewards',
                    icon: 'coins',
                    title: (
                        <Translation
                            id="earn.howYieldWorksScreen.benefits.wrappedNativeVault.second.title"
                            values={{ nativeSymbol: wrappedNativeSymbol, vaultTokenSymbol }}
                        />
                    ),
                    description: (
                        <Translation id="earn.howYieldWorksScreen.benefits.wrappedNativeVault.second.description" />
                    ),
                },
                {
                    id: 'yield-benefit-representation',
                    icon: 'lock',
                    title: (
                        <Translation
                            id="earn.howYieldWorksScreen.benefits.wrappedNativeVault.third.title"
                            values={{ vaultTokenSymbol }}
                        />
                    ),
                    description: (
                        <Translation
                            id="earn.howYieldWorksScreen.benefits.wrappedNativeVault.third.description"
                            values={{ nativeSymbol: wrappedNativeSymbol }}
                        />
                    ),
                },
                ...(bonusRewardTokenSymbol
                    ? [
                          {
                              id: 'yield-benefit-bonus-reward',
                              icon: 'coins' as const,
                              title: (
                                  <Translation id="earn.howYieldWorksScreen.benefits.wrappedNativeVault.fourth.title" />
                              ),
                              description: (
                                  <Translation
                                      id="earn.howYieldWorksScreen.benefits.wrappedNativeVault.fourth.description"
                                      values={{ bonusRewardTokenSymbol }}
                                  />
                              ),
                          },
                      ]
                    : []),
            ];
        }

        return [
            {
                id: 'yield-benefit-lock',
                icon: 'lock',
                title: (
                    <Translation
                        id="earn.howYieldWorksScreen.benefits.first.title"
                        values={{ tokenSymbol }}
                    />
                ),
                description: (
                    <Translation id="earn.howYieldWorksScreen.benefits.first.description" />
                ),
            },
            {
                id: 'yield-benefit-rewards',
                icon: 'trendUp',
                title: <Translation id="earn.automaticCompounding" />,
                description: (
                    <Translation id="earn.howYieldWorksScreen.benefits.second.description" />
                ),
            },
            {
                id: 'yield-benefit-representation',
                icon: 'coins',
                title: (
                    <Translation
                        id="earn.howYieldWorksScreen.benefits.third.title"
                        values={{ tokenSymbol, vaultTokenSymbol }}
                    />
                ),
                description: (
                    <Translation id="earn.howYieldWorksScreen.benefits.third.description" />
                ),
            },
            ...(bonusRewardTokenSymbol
                ? [
                      {
                          id: 'yield-benefit-bonus-reward',
                          icon: 'coin' as const,
                          title: (
                              <Translation
                                  id="earn.howYieldWorksScreen.benefits.fourth.title"
                                  values={{ bonusRewardTokenName: bonusRewardTokenSymbol }}
                              />
                          ),
                          description: (
                              <Translation id="earn.howYieldWorksScreen.benefits.fourth.description" />
                          ),
                      },
                  ]
                : []),
        ];
    }, [wrappedNativeSymbol, tokenSymbol, vaultTokenSymbol, bonusRewardTokenSymbol]);

    const timelineSections: HowEarnWorksTimelineSectionPreset[] = useMemo(
        () => [
            {
                id: 'deposit',
                title: <Translation id="earn.howYieldWorksScreen.depositTimelineTitle" />,
                iconName: 'arrowUpRight',
                items: [
                    ...(wrappedNativeSymbol !== null
                        ? [
                              {
                                  id: 'deposit.wrap',
                                  title: (
                                      <Translation
                                          id="earn.wrapNativeToken.title"
                                          values={{
                                              nativeSymbol: wrappedNativeSymbol,
                                              wrappedSymbol: tokenSymbol,
                                          }}
                                      />
                                  ),
                                  description: <Translation id="earn.networkFee" />,
                              },
                          ]
                        : []),
                    {
                        id: 'deposit.first',
                        title: (
                            <Translation id="earn.howYieldWorksScreen.depositTimeline.first.title" />
                        ),
                        description: <Translation id="earn.networkFee" />,
                    },
                    {
                        id: 'deposit.second',
                        title: <Translation id="earn.signTransaction" />,
                        description: <Translation id="earn.networkFee" />,
                    },
                    {
                        id: 'deposit.third',
                        title: (
                            <Translation
                                id="earn.howYieldWorksScreen.depositTimeline.third.title"
                                values={{ vaultTokenSymbol }}
                            />
                        ),
                        description: isApyAvailable(apy) ? (
                            <Translation
                                id={rateTranslationIds[rateLabelType]}
                                values={{
                                    [rateLabelType === 'rate' ? 'value' : 'apy']: formattedApy,
                                }}
                            />
                        ) : (
                            <Translation id="earn.notAvailableShort" />
                        ),
                        renderDescription: description => (
                            <ApyDottedUnderline onPress={onApyPress}>
                                {description}
                            </ApyDottedUnderline>
                        ),
                    },
                ],
            },
            {
                id: 'withdraw',
                title: <Translation id="earn.howYieldWorksScreen.withdrawTimelineTitle" />,
                iconName: 'arrowDownLeft',
                items: [
                    {
                        id: 'withdraw.first',
                        title: <Translation id="earn.signTransaction" />,
                        description: <Translation id="earn.networkFee" />,
                    },
                    ...(wrappedNativeSymbol !== null
                        ? [
                              {
                                  id: 'withdraw.unwrap',
                                  title: (
                                      <Translation
                                          id="earn.unwrapNativeToken.title"
                                          values={{
                                              nativeSymbol: wrappedNativeSymbol,
                                              wrappedSymbol: tokenSymbol,
                                          }}
                                      />
                                  ),
                                  description: <Translation id="earn.networkFee" />,
                              },
                          ]
                        : []),
                    {
                        id: 'withdraw.second',
                        title: (
                            <Translation
                                id="earn.receiveInAccount"
                                values={{
                                    displaySymbol: wrappedNativeSymbol ?? tokenSymbol,
                                }}
                            />
                        ),
                        description: <Translation id="earn.instantly" />,
                    },
                ],
            },
            ...(bonusRewardTokenSymbol
                ? [
                      {
                          id: 'claim',
                          title: <Translation id="earn.howYieldWorksScreen.claimTimelineTitle" />,
                          iconName: 'coins' as const,
                          items: [
                              {
                                  id: 'claim.first',
                                  title: <Translation id="earn.signTransaction" />,
                                  description: <Translation id="earn.networkFee" />,
                              },
                              {
                                  id: 'claim.second',
                                  title: (
                                      <Translation
                                          id="earn.receiveInAccount"
                                          values={{ displaySymbol: bonusRewardTokenSymbol }}
                                      />
                                  ),
                                  description: <Translation id="earn.instantly" />,
                              },
                          ],
                      },
                  ]
                : []),
        ],
        [
            wrappedNativeSymbol,
            tokenSymbol,
            vaultTokenSymbol,
            apy,
            formattedApy,
            rateLabelType,
            onApyPress,
            bonusRewardTokenSymbol,
        ],
    );

    return {
        benefitItems,
        timelineSections,
    };
};
