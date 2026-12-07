import { yup } from '@suite/forms';
import {
    type AccountType,
    getNetworkOptional,
    isAccountOfNetwork,
    isNetworkSymbol,
} from '@suite-common/wallet-config';
import {
    type WalletParams as CommonWalletParams,
    type GlobalSendReceiveType,
} from '@suite-common/wallet-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

const accountTypes = [
    'normal',
    'imported',
    'placeholder',
    'legacy',
    'segwit',
    'coinjoin',
    'taproot',
    'ledger',
] as const satisfies readonly AccountType[];

const earnParamsSchema = yup.object({
    symbol: yup.mixed<NetworkSymbol>().required(),
    accountIndex: yup.number().required(),
    accountType: yup.mixed<AccountType>().oneOf(accountTypes).required(),
    vaultAddress: yup.string().optional(),
});

export type EarnParams = yup.InferType<typeof earnParamsSchema>;

export function parseEarnParams(params: unknown): EarnParams | undefined {
    try {
        return earnParamsSchema.validateSync(params, { abortEarly: false, strict: true });
    } catch {
        return undefined;
    }
}

export type AssetParams = {
    symbol: NetworkSymbol;
    contractAddress?: string;
};

export const parseAssetParams = ({
    symbol,
    contractAddress,
}: Partial<Record<keyof AssetParams, string>>): AssetParams | undefined =>
    symbol !== undefined && isNetworkSymbol(symbol) ? { symbol, contractAddress } : undefined;

const dashboardParamsSchema = yup.object({
    networkSymbol: yup.mixed<NetworkSymbol>().notRequired(),
    modal: yup.mixed<NonNullable<GlobalSendReceiveType>>().oneOf(['send', 'receive']).required(),
});

export type DashboardParams = yup.InferType<typeof dashboardParamsSchema>;

export function parseDashboardParams(params: unknown): DashboardParams | undefined {
    try {
        return dashboardParamsSchema.validateSync(params, { abortEarly: false, strict: true });
    } catch {
        return undefined;
    }
}

export const decodeEarnVaultAddress = (rawVaultAddress?: string): string | undefined => {
    if (!rawVaultAddress) {
        return undefined;
    }

    try {
        return decodeURIComponent(rawVaultAddress);
    } catch {
        return undefined;
    }
};
type ValidateAccountRouteParamsParams = {
    symbol?: string;
    index?: string;
    rawAccountType?: string;
};

export const validateAccountRouteParams = ({
    symbol,
    index,
    rawAccountType,
}: ValidateAccountRouteParamsParams): CommonWalletParams => {
    if (!index) return;

    const network = getNetworkOptional(symbol);
    if (!network) return;

    const accountType = rawAccountType || 'normal';
    if (!isAccountOfNetwork(network, accountType)) return;

    const accountIndex = parseInt(index, 10);
    if (Number.isNaN(accountIndex)) return;

    return {
        symbol: network.symbol,
        accountIndex,
        accountType,
    };
};
