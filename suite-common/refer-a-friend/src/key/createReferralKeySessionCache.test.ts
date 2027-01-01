import { asWalletDescriptor } from '@trezor/device-utils';

import { createReferralKeySessionCache } from './createReferralKeySessionCache';
import { mockReferralKey } from '../../mocks/mockReferralWallet';

describe('createReferralKeySessionCache', () => {
    it('drops all wallet keys and ignores late writes after disposal', () => {
        const cache = createReferralKeySessionCache();
        const first = asWalletDescriptor('first');
        const second = asWalletDescriptor('second');
        cache.set(first, mockReferralKey);
        cache.set(second, mockReferralKey);

        cache.dispose();
        cache.dispose();

        expect(cache.get(first)).toBeNull();
        expect(cache.get(second)).toBeNull();

        cache.set(first, mockReferralKey);
        expect(cache.get(first)).toBeNull();
    });
});
