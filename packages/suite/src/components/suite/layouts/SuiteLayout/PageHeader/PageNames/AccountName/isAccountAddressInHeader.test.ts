import { isAccountAddressInHeader } from './isAccountAddressInHeader';

describe('the address in the header of an account page', () => {
    it('is shown on the overview with the asset-first Home', () => {
        expect(
            isAccountAddressInHeader({ routeName: 'wallet-index', isAssetFirstHome: true }),
        ).toBe(true);
    });

    it('is left out on the other tabs of the account', () => {
        expect(
            isAccountAddressInHeader({ routeName: 'wallet-details', isAssetFirstHome: true }),
        ).toBe(false);
    });

    it('is left out on the overview while the classic Home is shown', () => {
        expect(
            isAccountAddressInHeader({ routeName: 'wallet-index', isAssetFirstHome: false }),
        ).toBe(false);
    });
});
