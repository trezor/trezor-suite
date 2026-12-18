import { asNetworkSymbol } from '@trezor/network-module-types';

import { getEverstakePoolDeployment } from './deployments';

describe('getEverstakePoolDeployment', () => {
    it.each([
        {
            symbol: 'eth',
            poolAddress: '0xD523794C879D9eC028960a231F866758e405bE34',
            withdrawTreasuryAddress: '0x19449f0f696703Aa3b1485DfA2d855F33659397a',
            minStakeAmount: '10000000000000000',
        },
        {
            symbol: 'thod',
            poolAddress: '0x7967AcFc9EB46cA2d20076B61B05e224F2d0B8b3',
            withdrawTreasuryAddress: '0xCDd543223b6ef6CE26E7f80F7837c5C1A88aF683',
            minStakeAmount: '100000000000000000',
        },
    ])(
        'knows the $symbol pool, its treasury and its minimum stake',
        ({ symbol, poolAddress, withdrawTreasuryAddress, minStakeAmount }) => {
            expect(getEverstakePoolDeployment(asNetworkSymbol(symbol))).toEqual({
                poolAddress,
                withdrawTreasuryAddress,
                minStakeAmount,
            });
        },
    );

    it('refuses a network without an Everstake pool contract', () => {
        expect(() => getEverstakePoolDeployment(asNetworkSymbol('sol'))).toThrow(
            'Everstake has no pool contract on sol',
        );
    });
});
