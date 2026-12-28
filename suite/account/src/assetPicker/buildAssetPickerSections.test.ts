import { mockAccountToken, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

import { buildAssetPickerSections } from './buildAssetPickerSections';

const symbol = asNetworkSymbol('btc');
const account = mockWalletAccount({ symbol, balance: '125000000' });
const token = {
    ...mockAccountToken({ balance: '2', symbol: 'TEST' }),
    fiatValue: new BigNumber(7),
};
const native = { type: 'native' } as const;
const group = {
    key: 'hidden',
    label: 'Hidden',
    assets: [{ type: 'token', token }],
    isDisabled: true,
} as const;
const params = {
    accounts: [{ account, assets: [native], groups: [group] }],
    ratesBySymbol: { [symbol]: 4 },
} as const;

describe('buildAssetPickerSections', () => {
    it('preserves selection values and scopes the disabled group to its account', () => {
        const [section] = buildAssetPickerSections(params);
        const hidden = section?.groups?.[0];

        expect(section?.rows[0]?.value).toEqual({ account });
        expect(hidden?.key).toBe(`${account.key}:hidden`);
        expect(hidden?.rows[0]?.value).toEqual({ account, token });
        expect(hidden?.rows[0]?.isDisabled).toBe(true);
    });

    it('converts native subunits using only the matching network rate', () => {
        const otherAccount = mockWalletAccount({
            symbol: asNetworkSymbol('eth'),
            balance: '1000000000000000000',
        });
        const accounts = [...params.accounts, { account: otherAccount, assets: [native] }];
        const [btc, eth] = buildAssetPickerSections({ ...params, accounts });

        expect(btc?.rows[0]?.balance?.cryptoAmount).toBe('1.25');
        expect(btc?.rows[0]?.balance?.fiatAmount?.toFixed()).toBe('5');
        expect(btc?.groups?.[0]?.rows[0]?.balance?.fiatAmount?.toFixed()).toBe('7');
        expect(eth?.rows[0]?.balance?.fiatAmount).toBeNull();
    });

    it('keeps token amounts in units, including a missing rate or missing balance', () => {
        const [section] = buildAssetPickerSections({
            ...params,
            accounts: [
                {
                    account,
                    assets: [
                        { type: 'token', token },
                        { type: 'token', token: { ...token, balance: '0', fiatValue: null } },
                        { type: 'token', token: { ...token, balance: undefined } },
                    ],
                },
            ],
        });

        expect(section?.rows[0]?.balance?.cryptoAmount).toBe('2');
        expect(section?.rows[0]?.balance?.fiatAmount?.toFixed()).toBe('7');
        expect(section?.rows[1]?.balance).toEqual({ cryptoAmount: '0', fiatAmount: null });
        expect(section?.rows[2]?.balance).toBeUndefined();
    });
});
