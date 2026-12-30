import { type TronAccountExtraData } from '@trezor/blockchain-link-types';

import { getResourceGain } from './resourceUtils';

const resources = {
    totalEnergyLimit: 100,
    totalEnergyWeight: 10,
    totalBandwidthLimit: 200,
    totalBandwidthWeight: 50,
} as TronAccountExtraData;

describe('getResourceGain', () => {
    it('computes the energy an amount gains from the network limit and weight', () => {
        expect(getResourceGain('5', 'energy', resources)).toBe(50);
    });

    it('computes the bandwidth an amount gains', () => {
        expect(getResourceGain('5', 'bandwidth', resources)).toBe(20);
    });

    it('has no gain to name without the resources of the account', () => {
        expect(getResourceGain('5', 'energy', undefined)).toBeNull();
    });

    it('has no gain to name while the network limit or weight is missing or zero', () => {
        expect(
            getResourceGain('5', 'energy', { totalEnergyWeight: 0 } as TronAccountExtraData),
        ).toBeNull();
        expect(getResourceGain('5', 'energy', {} as TronAccountExtraData)).toBeNull();
        expect(
            getResourceGain('5', 'energy', { totalEnergyWeight: 10 } as TronAccountExtraData),
        ).toBeNull();
    });

    it.each(['', '0', '-1', 'abc'])('has no gain to name for the amount %p', amount => {
        expect(getResourceGain(amount, 'energy', resources)).toBeNull();
    });
});
