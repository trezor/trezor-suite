import type { TronAccountExtraData } from '@trezor/blockchain-link-types';
import type { TronResourceType } from '@trezor/network-tron-types';
import { BigNumber } from '@trezor/utils';

export type TronResourceBudget = {
    available: number;
    total: number;
};

/** The network's resource per staked TRX is `limit / weight`. */
export type TronResourceRate = {
    limit: number;
    weight: number;
};

export type TronAccountResources = {
    bandwidth: {
        /** Every account gets some bandwidth for free each day. */
        free: TronResourceBudget;
        staked: TronResourceBudget;
    };
    energy: TronResourceBudget;
    rates: Record<TronResourceType, TronResourceRate>;
};

type AccountLike = {
    networkType: string;
    misc?: unknown;
};

// The resources as Blockbook reports them, so a field renamed there fails to compile here instead
// of reading as zero.
type TronAccountLike = {
    networkType: 'tron';
    misc?: { tronResources?: TronAccountExtraData | undefined } | undefined;
};

// Only a Tron account carries the resources; the network type tells, as the account union does.
const isTronAccount = (account: AccountLike): account is AccountLike & TronAccountLike =>
    account.networkType === 'tron';

// A field the backend leaves out reads as zero, as the dashboard read it.
const toCount = (value: number | undefined): number =>
    value !== undefined && Number.isFinite(value) && value >= 0 ? value : 0;

// The resources of a Tron account; an account of another network, or one the backend reported no
// resources for, has none.
export const getTronAccountResources = (account: AccountLike): TronAccountResources => {
    const data = isTronAccount(account) ? account.misc?.tronResources : undefined;

    return {
        bandwidth: {
            free: {
                available: toCount(data?.availableFreeBandwidth),
                total: toCount(data?.totalFreeBandwidth),
            },
            staked: {
                available: toCount(data?.availableStakedBandwidth),
                total: toCount(data?.totalStakedBandwidth),
            },
        },
        energy: {
            available: toCount(data?.availableEnergy),
            total: toCount(data?.totalEnergy),
        },
        rates: {
            bandwidth: {
                limit: toCount(data?.totalBandwidthLimit),
                weight: toCount(data?.totalBandwidthWeight),
            },
            energy: {
                limit: toCount(data?.totalEnergyLimit),
                weight: toCount(data?.totalEnergyWeight),
            },
        },
    };
};

type GetTronResourceGainParams = {
    /** In TRX, as the forms spell it. */
    amountTrx: string;
    resource: TronResourceType;
    resources: TronAccountResources;
};

// What staking an amount of TRX for a resource yields: the network's resource per staked TRX;
// null while the network's rate is unknown or the amount is not a positive number.
export const getTronResourceGain = ({
    amountTrx,
    resource,
    resources,
}: GetTronResourceGainParams): number | null => {
    const trx = new BigNumber(amountTrx);
    const { limit, weight } = resources.rates[resource];

    if (!trx.isFinite() || trx.lte(0) || limit === 0 || weight === 0) return null;

    return trx.times(limit).div(weight).toNumber();
};
