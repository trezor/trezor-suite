import type { Account } from '@suite-common/wallet-types';
import type { NetworkSymbol } from '@trezor/network-module-types';

export type AssetActivationParams = {
    account: Account;
    contractAddress: string;
};

export type AssetActivationStatus = 'active' | 'inactive' | 'not-applicable';

export type AssetActivationResult = 'completed' | 'cancelled';

/** @serviceContract */
export type AssetActivation = {
    getStatus: (params: AssetActivationParams) => AssetActivationStatus;
    activate: (params: AssetActivationParams) => Promise<AssetActivationResult>;
    deactivate: (params: AssetActivationParams) => Promise<AssetActivationResult>;
    activateManually: (
        params: Pick<AssetActivationParams, 'account'>,
    ) => Promise<AssetActivationResult>;
};

/** @serviceContract */
export type GetAssetActivation = (networkSymbol: NetworkSymbol) => AssetActivation | null;

export type GetAssetActivationDep = {
    getAssetActivation: GetAssetActivation;
};

export const injectGetAssetActivation = (services: any): GetAssetActivationDep => ({
    getAssetActivation: services.getAssetActivation,
});
