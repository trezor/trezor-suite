import { yup } from '@suite/forms';
import { createSafeParser } from '@suite-common/schemas/src/general/createSafeParser';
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
import { z } from '@trezor/zod';

// Keyed by every account type, so a new one fails to compile until it is added here.
const accountTypeSchema = z.enum({
    normal: 'normal',
    imported: 'imported',
    placeholder: 'placeholder',
    legacy: 'legacy',
    segwit: 'segwit',
    coinjoin: 'coinjoin',
    taproot: 'taproot',
    ledger: 'ledger',
    root: 'root',
} as const satisfies { [Type in AccountType]: Type });

const networkSymbolSchema = z.custom<NetworkSymbol>(
    value => typeof value === 'string' && isNetworkSymbol(value),
    'Expected a network symbol',
);

const accountRouteParamsSchema = z.object({
    symbol: networkSymbolSchema,
    accountIndex: z.number().int().nonnegative(),
    accountType: accountTypeSchema,
});

const earnParamsSchema = accountRouteParamsSchema.extend({
    vaultAddress: z.string().optional(),
});

export type EarnParams = z.infer<typeof earnParamsSchema>;

export const parseEarnParams = createSafeParser(earnParamsSchema);

// The product id is validated by its own schema where the screen reads it.
const stakingParamsSchema = accountRouteParamsSchema.extend({
    productId: z.string().min(1),
});

export type StakingParams = z.infer<typeof stakingParamsSchema>;

export const parseStakingParams = createSafeParser(stakingParamsSchema);

export type AssetParams = {
    symbol: NetworkSymbol;
    contractAddress?: string;
};

export const parseAssetParams = ({
    symbol,
    contractAddress,
}: Partial<Record<keyof AssetParams, string>>): AssetParams | undefined =>
    symbol !== undefined && isNetworkSymbol(symbol) ? { symbol, contractAddress } : undefined;

export type MultichainAccountParams = {
    accountNumber: number;
};

export type MultichainAccountAssetParams = MultichainAccountParams & AssetParams;

export const parseMultichainAccountParams = (
    accountNumber: string | undefined,
): MultichainAccountParams | undefined => {
    const parsed = Number(accountNumber);

    return Number.isInteger(parsed) && parsed > 0 ? { accountNumber: parsed } : undefined;
};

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

export const decodeHashSegment = (rawSegment?: string): string | undefined => {
    if (!rawSegment) {
        return undefined;
    }

    try {
        return decodeURIComponent(rawSegment);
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
