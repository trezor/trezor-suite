import { useNativeYieldVault } from '@suite-common/earn-stablecoin';
import { useNetworkStakingRate } from '@suite-common/earn-staking';
import { getNetworkDisplaySymbol } from '@suite-common/wallet-config';
import { type Account } from '@suite-common/wallet-types';
import { getBestPromotedRate, useFormattedEarnRate } from '@suite-native/earn';
import { Translation } from '@suite-native/intl';

import { EarnPromoBanner } from './EarnPromoBanner';

interface EthEarnPromoBannerProps {
    account: Account;
    onExplore?: () => void;
}

export const EthEarnPromoBanner = ({ account, onExplore }: EthEarnPromoBannerProps) => {
    const nativeYieldVault = useNativeYieldVault({ account });
    const stakingRate = useNetworkStakingRate({
        networkSymbol: account.symbol,
        accountKey: account.key,
    });

    const bestRate = getBestPromotedRate({
        vaultApy: nativeYieldVault.bestVault?.apy ?? null,
        stakingRate: stakingRate.rate,
    });
    const apyFormatted = useFormattedEarnRate(bestRate?.apy);
    const displaySymbol = getNetworkDisplaySymbol(account.symbol);

    return (
        <EarnPromoBanner
            symbol={account.symbol}
            title={
                <Translation
                    id={
                        bestRate ? 'earn.promo.titleUpToApy' : 'earn.promo.staking.titleWithoutRate'
                    }
                    values={{ apy: apyFormatted, displaySymbol }}
                />
            }
            description={
                <Translation id="earn.promo.staking.eth.description" values={{ displaySymbol }} />
            }
            onExplore={onExplore}
        />
    );
};
