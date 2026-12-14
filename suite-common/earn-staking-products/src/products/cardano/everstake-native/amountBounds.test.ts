import { mockStakingAccount } from '@suite-common/earn-staking-common/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { getCardanoEverstakeNativeProductAmountBounds } from './amountBounds';

const bounds = (availableBalance: string) =>
    getCardanoEverstakeNativeProductAmountBounds({
        account: mockStakingAccount({ symbol: asNetworkSymbol('ada'), availableBalance }),
        position: null,
        operation: 'stake',
        options: {},
    });

describe('getCardanoEverstakeNativeProductAmountBounds', () => {
    it('takes the whole available balance as a stake', () => {
        expect(bounds('80000000000000')).toEqual({ min: '80000000000000', max: '80000000000000' });
    });

    it('bounds nothing on a balance it cannot read', () => {
        expect(bounds('')).toEqual({ min: '1', max: '0' });
    });
});
