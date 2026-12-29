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

    const displaySymbol = <AssetSymbol networkSymbol={networkSymbol} />;

    const highlights: EarnInANutshellHighlight[] = (() => {
        switch (networkType) {
            case 'ethereum':
                return [
                    {
                        icon: LockSimpleIcon,
                        content: (
                            <Translation
                                id="TR_EARN_STAKING_STAKED_AMOUNT_LOCKED"
                                values={{ displaySymbol }}
                            />
                        ),
                    },
                    {
                        icon: HandCoinsIcon,
                        content: (
                            <Translation
                                id="TR_EARN_STAKING_COMPOUND_REWARDS_DESCRIPTION"
                                values={{ displaySymbol }}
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
                                id="TR_EARN_STAKING_STAKED_AMOUNT_LOCKED"
                                values={{ displaySymbol }}
                            />
                        ),
                    },
                    {
                        icon: HandCoinsIcon,
                        content: (
                            <Translation
                                id="TR_EARN_STAKING_COMPOUND_REWARDS_DESCRIPTION"
                                values={{ displaySymbol }}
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
                                id="TR_EARN_STAKING_ADA_YOUR_FUNDS_STAY_ACCESSIBLE"
                                values={{ displaySymbol }}
                            />
                        ),
                    },
                    {
                        icon: HandCoinsIcon,
                        content: (
                            <Translation
                                id="TR_EARN_STAKING_ADA_ALL_FUNDS_STAKED"
                                values={{ displaySymbol }}
                            />
                        ),
                    },
                    {
                        icon: ScrollIcon,
                        content: (
                            <Translation
                                id="TR_EARN_STAKING_ADA_RETURNABLE_DEPOSIT_IS_REQUIRED"
                                values={{ displaySymbol }}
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
