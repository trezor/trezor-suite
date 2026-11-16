import { type TxKeyPath } from '@suite-native/intl';

export const earnBalanceColors = {
    available: 'elementFillAccentVioletBold',
    unstaked: 'elementFillNeutralSoft',
    staked: 'elementFillBrandBold',
    unstaking: 'elementFillInfoBold',
} as const;

export type EarnBalanceType = keyof typeof earnBalanceColors;

export type UnstakedEarnBalanceType = Exclude<EarnBalanceType, 'staked' | 'unstaking'>;

export const earnBalanceLabelTranslationKeys = {
    available: 'moduleAssets.assetDetailScreen.earnSection.available',
    unstaked: 'moduleAssets.assetDetailScreen.earnSection.unstaked',
    staked: 'moduleAssets.assetDetailScreen.earnSection.staked',
    unstaking: 'moduleAssets.assetDetailScreen.earnSection.unstaking',
} as const satisfies Record<EarnBalanceType, TxKeyPath>;
