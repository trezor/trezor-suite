import { type RouteParams } from '@suite/router';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { isAccountSelected } from './isAccountSelected';

const ETH = asNetworkSymbol('eth');

const account = { symbol: ETH, accountType: 'normal', index: 0 } as const;

const params: RouteParams = { symbol: ETH, accountType: 'normal', accountIndex: 0 };

describe('isAccountSelected', () => {
    it('selects the account a wallet page shows', () => {
        expect(isAccountSelected({ account, routerApp: 'wallet', params })).toBe(true);
    });

    it('selects no other account of a wallet page', () => {
        expect(
            isAccountSelected({
                account: { ...account, index: 1 },
                routerApp: 'wallet',
                params,
            }),
        ).toBe(false);
    });

    it.each(['earn-staking', 'earn-yield'] as const)(
        'leaves the account of an %s page to the Earn item',
        routerApp => {
            expect(isAccountSelected({ account, routerApp, params })).toBe(false);
        },
    );
});
