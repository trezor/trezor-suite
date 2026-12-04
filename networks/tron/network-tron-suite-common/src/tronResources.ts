import { BigNumber } from '@trezor/utils';

export const TRON_RESOURCES = ['bandwidth', 'energy'] as const;

export type TronResource = (typeof TRON_RESOURCES)[number];

/** The resources of an account as Blockbook reports them, every field a count. */
export type TronAccountResourcesData = {
    availableStakedBandwidth: number;
    totalStakedBandwidth: number;
    availableFreeBandwidth: number;
    totalFreeBandwidth: number;
    availableEnergy: number;
    totalEnergy: number;
    totalEnergyLimit: number;
    totalEnergyWeight: number;
    totalBandwidthLimit: number;
    totalBandwidthWeight: number;
};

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
    rates: Record<TronResource, TronResourceRate>;
};

type AccountLike = {
    networkType: string;
    misc?: unknown;
};

type TronAccountLike = {
    networkType: 'tron';
    misc?: { tronResources?: Partial<TronAccountResourcesData> | undefined } | undefined;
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
    resource: TronResource;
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
