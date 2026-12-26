import { type Account } from '@suite-common/wallet-types';

import { getSignerAddress } from './signDataUtils';
import { accountEth } from '../../__fixtures__/utils';

describe('getSignerAddress', () => {
    it('returns undefined when no account is provided', () => {
        expect(getSignerAddress(undefined)).toBeUndefined();
    });

    it('returns the unused address for an ethereum account', () => {
        expect(getSignerAddress(accountEth as unknown as Account)).toBe('ethDescriptor');
    });
});
