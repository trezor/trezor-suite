import { useNativeYieldVault } from '@suite-common/earn-stablecoin';
import { useNetworkStakingRate } from '@suite-common/earn-staking';
import { type Account } from '@suite-common/wallet-types';
import { isApyAvailable } from '@suite-common/wallet-utils';

export const useEarnEthBanner = (account: Account) => {
    const { rate: stakingRate } = useNetworkStakingRate({
        networkSymbol: account.symbol,
        accountKey: account.key,
    });
    const { hasYieldOption, bestVault, isPending } = useNativeYieldVault({ account });

    const apyCandidates = [stakingRate, bestVault?.apy].filter(
        (apyCandidate): apyCandidate is number => isApyAvailable(apyCandidate),
    );
    const apy = apyCandidates.length > 0 ? Math.max(...apyCandidates) : null;

    return { isResolving: isPending, hasYieldOption, apy };
};
