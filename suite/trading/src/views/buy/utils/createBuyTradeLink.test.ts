import { type DesktopApiDep } from '@suite/desktop-app-api';
import { mockGetHttpReceiverAddress } from '@suite/desktop-app-api/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { createBuyTradeLink } from './createBuyTradeLink';

const PAYMENT_ID = 'e709df77-ee9e-4d12-98c2-84004a19c546';

describe('createBuyTradeLink', () => {
    it('returns a transaction detail link for the account and payment', async () => {
        const deps: DesktopApiDep<'getHttpReceiverAddress'> = {
            desktopApi: { getHttpReceiverAddress: mockGetHttpReceiverAddress() },
        };

        const link = await createBuyTradeLink(deps, {
            account: { index: 1, accountType: 'normal', symbol: asNetworkSymbol('btc') },
            paymentId: PAYMENT_ID,
        });

        expect(link).toBe(
            `${window.location.origin}/coinmarket-redirect#detail/btc/normal/1/${PAYMENT_ID}`,
        );
    });
});
