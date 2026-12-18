import { type TokenAddress } from '@suite-common/tokens';
import { type AccountKey } from '@suite-common/wallet-types';
import { type StaticSessionId } from '@trezor/device-utils';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { type Branded } from '@trezor/type-utils';

export type WalletAssetKey = string & Branded<'WalletAssetKey'>;

export type AssetAccountKey = string & Branded<'AssetAccountKey'>;

const ASSET_KEY_SEPARATOR = '/';

const NATIVE_TOKEN_CONTRACT = '';

type WalletAssetKeyParams = {
    deviceState: StaticSessionId;
    networkSymbol: NetworkSymbol;
    contractAddress?: TokenAddress;
};

export const getWalletAssetKey = ({
    deviceState,
    networkSymbol,
    contractAddress,
}: WalletAssetKeyParams): WalletAssetKey =>
    [deviceState, networkSymbol, contractAddress ?? NATIVE_TOKEN_CONTRACT].join(
        ASSET_KEY_SEPARATOR,
    ) as WalletAssetKey;

type AssetAccountKeyParams = {
    accountKey: AccountKey;
    contractAddress: TokenAddress | undefined;
};

export const getAssetAccountKey = ({
    accountKey,
    contractAddress,
}: AssetAccountKeyParams): AssetAccountKey =>
    [accountKey, contractAddress ?? NATIVE_TOKEN_CONTRACT].join(
        ASSET_KEY_SEPARATOR,
    ) as AssetAccountKey;
