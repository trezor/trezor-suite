import { AssetSymbol } from '@suite/assets';
import { Translation } from '@suite/intl';
import { type NetworkType } from '@suite-common/wallet-config';
import { isStakingNetworkType } from '@suite-common/wallet-utils';
import {
    ArrowBendDoubleUpLeftIcon,
    HandCoinsIcon,
    LockSimpleIcon,
    ScrollIcon,
    WalletIcon,
} from '@trezor/icons';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { exhaustive } from '@trezor/type-utils';

import {
    type EarnInANutshellHighlight,
    EarnInANutshellHighlights,
} from './EarnInANutshellHighlights';

interface StakingEarnInANutshellHighlightsProps {
    networkType: NetworkType;
    networkSymbol: NetworkSymbol;
    unstakingPeriod: number | null;
}

export const StakingEarnInANutshellHighlights = ({
    networkType,
    networkSymbol,
    unstakingPeriod,
}: StakingEarnInANutshellHighlightsProps) => {
    if (!isStakingNetworkType(networkType)) return null;

    const networkDisplaySymbol = <AssetSymbol networkSymbol={networkSymbol} />;

    const highlights: EarnInANutshellHighlight[] = (() => {
        switch (networkType) {
            case 'ethereum':
                return [
                    {
                        icon: LockSimpleIcon,
                        content: (
                            <Translation
                                id="TR_EARN_STAKED_AMOUNT_LOCKED"
                                values={{ networkDisplaySymbol }}
                            />
                        ),
                    },
                    {
                        icon: HandCoinsIcon,
                        content: (
                            <Translation
                                id="TR_EARN_STAKE_REWARDS"
                                values={{ networkDisplaySymbol }}
                            />
                        ),
                    },
                    {
                        icon: ArrowBendDoubleUpLeftIcon,
                        content:
                            unstakingPeriod === null ? (
                                <Translation id="TR_EARN_STAKING_UNSTAKING_TAKES_WITHOUT_DAYS" />
                            ) : (
                                <Translation
                                    id="TR_EARN_STAKING_UNSTAKING_TAKES"
                                    values={{ count: unstakingPeriod }}
                                />
                            ),
                    },
                ];
            case 'solana':
                return [
                    {
                        icon: LockSimpleIcon,
                        content: (
                            <Translation
                                id="TR_EARN_STAKED_AMOUNT_LOCKED"
                                values={{ networkDisplaySymbol }}
                            />
                        ),
                    },
                    {
                        icon: HandCoinsIcon,
                        content: (
                            <Translation
                                id="TR_EARN_STAKE_REWARDS"
                                values={{ networkDisplaySymbol }}
                            />
                        ),
                    },
                    {
                        icon: ArrowBendDoubleUpLeftIcon,
                        content:
                            unstakingPeriod === null ? (
                                <Translation id="TR_EARN_STAKING_UNSTAKING_TAKES_WITHOUT_DAYS" />
                            ) : (
                                <Translation
                                    id="TR_EARN_STAKING_UNSTAKING_TAKES"
                                    values={{ count: unstakingPeriod }}
                                />
                            ),
                    },
                ];
            case 'cardano':
                return [
                    {
                        icon: WalletIcon,
                        content: (
                            <Translation
                                id="TR_EARN_YOUR_FUNDS_STAY_ACCESSIBLE"
                                values={{ networkDisplaySymbol }}
                            />
                        ),
                    },
                    {
                        icon: HandCoinsIcon,
                        content: (
                            <Translation
                                id="TR_EARN_STAKE_ALL_YOUR_FUNDS_IS_STAKED"
                                values={{ networkDisplaySymbol }}
                            />
                        ),
                    },
                    {
                        icon: ScrollIcon,
                        content: (
                            <Translation
                                id="TR_EARN_RETURNABLE_DEPOSIT_IS_REQUIRED"
                                values={{ networkDisplaySymbol }}
                            />
                        ),
                    },
                ];
            case 'tron':
                return [];
            default:
                return exhaustive(networkType);
        }
    })();

    return <EarnInANutshellHighlights items={highlights} />;
};
