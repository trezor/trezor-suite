import { useSelector } from 'react-redux';

import { selectIsRegionRestricted } from '@suite/regions';
import { TokenMetadataProvider } from '@suite-common/token';
import {
    type AccountsRootState,
    type EarnListRootState,
    type YieldListItem,
    selectAccountByKey,
    selectYieldListItemFiatAmount,
} from '@suite-common/wallet-core';

import { useOpenYieldVault } from '../../yield/hooks/useOpenYieldVault';
import { EarnPositionCard } from '../EarnPositionCard';
import { EarnRateBadge } from '../EarnRateBadge';

type YieldPositionCardProps = {
    position: YieldListItem;
};

export const YieldPositionCard = ({ position }: YieldPositionCardProps) => {
    const isRegionRestricted = useSelector(selectIsRegionRestricted);
    const {
        accountKey,
        networkSymbol,
        vaultName,
        apy,
        token,
        tokenSymbol,
        tokenBalance,
        tokenContractAddress,
        receiptTokenContract,
    } = position;

    const account = useSelector((state: AccountsRootState) =>
        selectAccountByKey(state, accountKey),
    );

    const fiatAmount = useSelector((state: EarnListRootState) =>
        selectYieldListItemFiatAmount(state, position),
    );

    const onPositionCardClick = useOpenYieldVault({
        from: 'earn-positions',
        account,
        vaultId: position.yieldId,
        vaultAddress: receiptTokenContract,
    });

    if (!account) return null;

    const underlyingToken = {
        contract: tokenContractAddress,
        symbol: tokenSymbol,
        decimals: token?.decimals,
    };

    return (
        <TokenMetadataProvider sources={[{ networkSymbol, tokens: [underlyingToken] }]}>
            <EarnPositionCard
                contractAddress={tokenContractAddress}
                label={vaultName}
                account={account}
                balance={{ cryptoAmount: tokenBalance, fiatAmount }}
                badges={!isRegionRestricted && <EarnRateBadge rateKind="apy" rate={apy} />}
                onClick={onPositionCardClick}
            />
        </TokenMetadataProvider>
    );
};
