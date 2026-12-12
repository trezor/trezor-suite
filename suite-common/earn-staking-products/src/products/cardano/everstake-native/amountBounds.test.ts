import { mockStakingAccount } from '@suite-common/earn-staking-common/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { getCardanoEverstakeNativeProductAmountBounds } from './amountBounds';
import { CARDANO_EVERSTAKE_NATIVE_PRODUCT_LIMITS } from './limits';

const ADA = '000000';

describe('getCardanoEverstakeNativeProductAmountBounds', () => {
    it('caps a stake at the product maximum', () => {
        expect(
            getCardanoEverstakeNativeProductAmountBounds({
                account: mockStakingAccount({
                    symbol: asNetworkSymbol('ada'),
                    balance: `80000000${ADA}`,
                }),
                position: null,
                operation: 'stake',
                options: {},
                limits: CARDANO_EVERSTAKE_NATIVE_PRODUCT_LIMITS,
            }),
        ).toEqual({ min: '0', max: `72000000${ADA}` });
    });
});
