import { createQueryKeys } from '@suite-common/react-query';
import type { TokenAddress } from '@suite-common/tokens';
import type { BaseCurrencyCode } from '@trezor/blockchain-link-types';
import type { BackendType } from '@trezor/network-module-suite-common-types';
import type { NetworkSymbol } from '@trezor/network-module-types';

export const assetsQueryKeys = createQueryKeys('assets', {
    // The parent key is the prefix that refreshes every price query of one asset.
    assetPrice: (symbol: NetworkSymbol | undefined, tokenAddress: TokenAddress | undefined) => ({
        queryKey: [symbol, tokenAddress],
        contextQueries: {
            weekAgo: (
                isErc4626Token: boolean,
                fiatCurrency: BaseCurrencyCode,
                backendType: BackendType | undefined,
            ) => [isErc4626Token, fiatCurrency, backendType],
        },
    }),
});
