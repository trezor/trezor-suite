import { AssetSymbol } from '@suite/assets';
import { Translation } from '@suite/intl';
import { type StakingNetworkType } from '@suite-common/wallet-config';
import { isApyAvailable } from '@suite-common/wallet-utils';
import { HandCoinsIcon, PiggyBankIcon, WalletIcon } from '@trezor/icons';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { exhaustive } from '@trezor/type-utils';

import { useFormatApy } from '#src/hooks/earn/useFormatApy';

import {
    type EarnInANutshellHighlight,
    EarnInANutshellHighlights,
} from './EarnInANutshellHighlights';

interface UpdateEarnInANutshellHighlightsProps {
    networkType: StakingNetworkType;
    networkSymbol: NetworkSymbol;
    apy: number | null;
}

export const UpdateEarnInANutshellHighlights = ({
    networkType,
    networkSymbol,
    apy,
}: UpdateEarnInANutshellHighlightsProps) => {
    const formatApyValue = useFormatApy();
    const displaySymbol = <AssetSymbol networkSymbol={networkSymbol} />;

    const highlights: EarnInANutshellHighlight[] = [
        {
            icon: PiggyBankIcon,
            content: (
                <Translation
                    id={
                        isApyAvailable(apy)
                            ? 'TR_EARN_STAKING_ADA_APY_WITH_EVERSTAKE'
                            : 'TR_EARN_STAKING_ADA_EVERSTAKE_NO_RATE'
                    }
                    values={{ apy: formatApyValue(apy), displaySymbol }}
                />
            ),
        },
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
                <Translation id="TR_EARN_STAKING_ADA_ALL_FUNDS_STAKED" values={{ displaySymbol }} />
            ),
        },
    ];

    switch (networkType) {
        case 'ethereum':
        case 'cardano':
        case 'solana':
            return <EarnInANutshellHighlights items={highlights} />;
        case 'tron':
            return null;
        default:
            return exhaustive(networkType);
    }
};
