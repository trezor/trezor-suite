import { type YieldDtoV2, useAllYieldOpportunities } from '@suite-common/earn-stablecoin-api';
import { type TokenAddress } from '@suite-common/tokens';
import { getNetworkType } from '@suite-common/wallet-config';
import { getYieldVaultByOutputTokenAddress } from '@suite-common/wallet-core';
import { type NetworkSymbol } from '@trezor/network-module-types';

type UseYieldVaultByOutputTokenAddressParams = {
    networkSymbol: NetworkSymbol | undefined;
    outputTokenAddress: TokenAddress | undefined;
};

export const useYieldVaultByOutputTokenAddress = ({
    networkSymbol,
    outputTokenAddress,
}: UseYieldVaultByOutputTokenAddressParams): YieldDtoV2 | null => {
    const isVaultLookupRelevant =
        networkSymbol !== undefined &&
        outputTokenAddress !== undefined &&
        getNetworkType(networkSymbol) === 'ethereum';
    const { data: vaults } = useAllYieldOpportunities({ enabled: isVaultLookupRelevant });

    if (!isVaultLookupRelevant) {
        return null;
    }

    return getYieldVaultByOutputTokenAddress({ vaults, networkSymbol, outputTokenAddress }) ?? null;
};
