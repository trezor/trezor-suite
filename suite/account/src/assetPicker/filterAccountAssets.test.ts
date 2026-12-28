import { mockAccountToken, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { type AccountAsset, type AccountAssets } from './accountAssetTypes';
import { filterAccountAssets } from './filterAccountAssets';

const createAccount = (index: number) =>
    mockWalletAccount({
        symbol: asNetworkSymbol('eth'),
        index,
        descriptor: asAccountDescriptor(`eth${index}`),
    });

const createToken = (symbol: string, name: string): AccountAsset => ({
    type: 'token',
    token: { ...mockAccountToken({ symbol, name, contract: `0x${symbol}` }), fiatValue: null },
});

const native = { type: 'native' } as const;
const usdt = createToken('USDT', 'Tether');
const link = createToken('LINK', 'Chainlink');
const first = { account: createAccount(0), assets: [native, usdt, link] };
const second = { account: createAccount(1), assets: [native, link] };
const accounts = [first, second];
const group = { key: 'hidden', label: 'Hidden', assets: [usdt, link] };

type FilterParams = {
    search: string;
    shouldKeepNativeOnTokenMatch?: boolean;
    accounts?: readonly AccountAssets[];
};

const filter = (params: FilterParams) =>
    filterAccountAssets({
        accounts,
        getAccountLabel: account => (account.index === 1 ? 'Savings' : 'Ethereum #1'),
        ...params,
    });

describe('filterAccountAssets', () => {
    it('returns the original accounts without a search', () => {
        expect(filter({ search: '' })).toBe(accounts);
    });

    it('keeps the native asset on a token match when requested', () => {
        expect(filter({ search: 'usdt', shouldKeepNativeOnTokenMatch: true })).toEqual([
            { ...first, assets: [native, usdt] },
        ]);
    });

    it('lists only the matching token by default', () => {
        expect(filter({ search: 'usdt' })).toEqual([{ ...first, assets: [usdt] }]);
    });

    it('ignores surrounding whitespace when matching tokens', () => {
        expect(filter({ search: ' usdt ' })).toEqual([{ ...first, assets: [usdt] }]);
    });

    it('keeps all assets for an account matched by number', () => {
        expect(filter({ search: '#2' })).toEqual([second]);
    });

    it('narrows a group to its matches and optionally keeps the native asset', () => {
        const entry = { ...first, assets: [native], groups: [group] };
        const params = { search: 'usdt', accounts: [entry] };
        const groups = [{ ...group, assets: [usdt] }];

        expect(filter(params)).toEqual([{ ...entry, assets: [], groups }]);
        expect(filter({ ...params, shouldKeepNativeOnTokenMatch: true })).toEqual([
            { ...entry, groups },
        ]);
    });

    it('finds a token-only account by label and keeps its rows and groups', () => {
        const entry = { ...second, assets: [link], groups: [{ ...group, assets: [usdt] }] };

        expect(filter({ search: 'savings', accounts: [entry] })).toEqual([entry]);
    });
});
