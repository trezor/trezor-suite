import {
    type TronAccountResourcesData,
    getTronAccountResources,
    getTronResourceGain,
} from './tronResources';

const data: TronAccountResourcesData = {
    availableStakedBandwidth: 100,
    totalStakedBandwidth: 400,
    availableFreeBandwidth: 600,
    totalFreeBandwidth: 600,
    availableEnergy: 13_000,
    totalEnergy: 15_000,
    totalEnergyLimit: 100,
    totalEnergyWeight: 10,
    totalBandwidthLimit: 80,
    totalBandwidthWeight: 20,
};

const resources = getTronAccountResources({ networkType: 'tron', misc: { tronResources: data } });

describe('getTronAccountResources', () => {
    it('reads the budgets and the rates of an account', () => {
        expect(resources).toEqual({
            bandwidth: {
                free: { available: 600, total: 600 },
                staked: { available: 100, total: 400 },
            },
            energy: { available: 13_000, total: 15_000 },
            rates: {
                bandwidth: { limit: 80, weight: 20 },
                energy: { limit: 100, weight: 10 },
            },
        });
    });

    it('reads zeros for an account without the Tron data', () => {
        expect(getTronAccountResources({ networkType: 'tron', misc: undefined })).toEqual(
            getTronAccountResources({ networkType: 'tron', misc: { tronResources: {} } }),
        );
        expect(
            getTronAccountResources({ networkType: 'ethereum', misc: { nonce: '1' } }).energy,
        ).toEqual({ available: 0, total: 0 });
    });

    it('reads a malformed count as zero', () => {
        expect(
            getTronAccountResources({
                networkType: 'tron',
                misc: { tronResources: { ...data, totalEnergy: Number.NaN, availableEnergy: -1 } },
            }).energy,
        ).toEqual({ available: 0, total: 0 });
    });
});

describe('getTronResourceGain', () => {
    it('yields the resource per staked TRX', () => {
        expect(getTronResourceGain({ amountTrx: '5', resource: 'energy', resources })).toBe(50);
        expect(getTronResourceGain({ amountTrx: '5', resource: 'bandwidth', resources })).toBe(20);
    });

    it('is unknown without the rate of the resource', () => {
        const withoutRate = getTronAccountResources({
            networkType: 'tron',
            misc: { tronResources: { ...data, totalEnergyWeight: 0 } },
        });

        expect(
            getTronResourceGain({ amountTrx: '5', resource: 'energy', resources: withoutRate }),
        ).toBeNull();
        expect(
            getTronResourceGain({
                amountTrx: '5',
                resource: 'bandwidth',
                resources: getTronAccountResources({ networkType: 'tron' }),
            }),
        ).toBeNull();
    });

    it.each(['', '0', '-1', 'abc'])('is unknown for the amount %p', amountTrx => {
        expect(getTronResourceGain({ amountTrx, resource: 'energy', resources })).toBeNull();
    });
});
