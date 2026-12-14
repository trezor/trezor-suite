import { selectSelectedDeviceKey } from '@suite-common/device';
import { useYieldVaultApy } from '@suite-common/earn-stablecoin';
import { selectIsStakingPromotedSymbol, useNetworkStakingRate } from '@suite-common/earn-staking';
import { type TokenAddress, type TokenSymbol } from '@suite-common/tokens';
import { isApyAvailable } from '@suite-common/wallet-utils';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { YieldBadge } from '#src/components/earn/YieldBadge/YieldBadge';
import { useSelector } from '#src/hooks/suite/useSelector';

type AssetApyBadgeProps = {
    symbol: NetworkSymbol;
    contractAddress: TokenAddress | undefined;
    tokenSymbol: TokenSymbol | null;
    tokenDecimals: number | undefined;
};

export const AssetApyBadge = (props: AssetApyBadgeProps) => {
    const isToken = props.contractAddress !== undefined;
    const vaultApy = useYieldVaultApy(props);

    // A row advertises mainnet products only; a stake switched off remotely still has its rate,
    // as the table always showed it.
    const isStakingAdvertised = useSelector(
        state =>
            !isToken &&
            selectIsStakingPromotedSymbol(
                state,
                props.symbol,
                'offered',
                selectSelectedDeviceKey(state),
            ),
    );

    const { rate: stakingApy, rateKind } = useNetworkStakingRate({
        networkSymbol: isStakingAdvertised ? props.symbol : null,
    });

    const apy = Math.max(
        ...[vaultApy, stakingApy].filter((rate): rate is number => isApyAvailable(rate)),
    );

    if (!isApyAvailable(apy)) {
        return null;
    }

    // A Home row stands for every account holding the asset, so whether one of them already
    // earns this rate is not known here: the badge is always the offer, as on the token list.
    return <YieldBadge rate={apy} rateKind={rateKind ?? 'apy'} variant="inactive" />;
};
