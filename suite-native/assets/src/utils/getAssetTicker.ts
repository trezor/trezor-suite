import { type TokenAddress } from '@suite-common/tokens';
import { type TickerId } from '@suite-common/wallet-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

type GetAssetTickerParams = {
    networkSymbol: NetworkSymbol;
    tokenContract?: TokenAddress;
    isErc4626Token: boolean;
};

export const getAssetTicker = ({
    networkSymbol,
    tokenContract,
    isErc4626Token,
}: GetAssetTickerParams): TickerId => ({
    symbol: networkSymbol,
    tokenAddress: tokenContract,
    protocols: isErc4626Token ? ['erc4626'] : undefined,
});
