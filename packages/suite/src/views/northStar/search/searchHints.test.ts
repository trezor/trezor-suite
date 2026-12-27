import { toTokenAddress } from '@suite-common/tokens';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

import { type SearchAccount, type SearchAsset } from './globalSearchTypes';
import { buildSearchGroups } from './globalSearchUtils';
import { parseSearchCommands } from './searchCommands';
import { buildSearchHints } from './searchHints';
import { type MultichainAccountId } from '../multichainAccounts/multichainAccountTypes';

const BTC = asNetworkSymbol('btc');
const ETH = asNetworkSymbol('eth');

const USDC_ON_ETHEREUM = toTokenAddress('0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48');

const mockAccount = (index: number, name: string): SearchAccount => ({
    multichainAccountId: `state@device:0/${index}` as MultichainAccountId,
    name,
    icon: 'wallet',
    colour: '#0F6148',
    fiatValue: new BigNumber(0),
});

const main = mockAccount(0, 'Main');
const savings = mockAccount(1, 'Savings');

type MockAssetParams = Pick<SearchAsset, 'networkSymbol' | 'name' | 'symbol'> & {
    contractAddress?: SearchAsset['contractAddress'];
    fiatValue: number;
    holders: readonly SearchAccount[];
};

const mockAsset = ({
    networkSymbol,
    contractAddress,
    name,
    symbol,
    fiatValue,
    holders,
}: MockAssetParams): SearchAsset => ({
    id: `${networkSymbol}/${contractAddress ?? ''}`,
    networkSymbol,
    contractAddress,
    name,
    symbol,
    networkName: name,
    fiatValue: new BigNumber(fiatValue),
    holders: holders.map(({ multichainAccountId, name: accountName }) => ({
        multichainAccountId,
        accountName,
    })),
});

const bitcoin = mockAsset({
    networkSymbol: BTC,
    name: 'Bitcoin',
    symbol: 'BTC',
    fiatValue: 1000,
    holders: [main, savings],
});
const ether = mockAsset({
    networkSymbol: ETH,
    name: 'Ethereum',
    symbol: 'ETH',
    fiatValue: 800,
    holders: [main],
});
const usdc = mockAsset({
    networkSymbol: ETH,
    contractAddress: USDC_ON_ETHEREUM,
    name: 'USD Coin',
    symbol: 'USDC',
    fiatValue: 500,
    holders: [main],
});

describe('buildSearchHints', () => {
    it('offers nothing for a wallet without accounts', () => {
        expect(buildSearchHints({ assets: [bitcoin, ether, usdc], accounts: [] })).toEqual([]);
    });

    it('names no account while there is only one', () => {
        const hints = buildSearchHints({ assets: [bitcoin, ether, usdc], accounts: [main] });

        expect(hints).toEqual(['receive btc', 'send eth']);
    });

    it('uses the assets and account names of the wallet', () => {
        const hints = buildSearchHints({
            assets: [bitcoin, ether, usdc],
            accounts: [main, savings],
        });

        expect(hints).toEqual([
            'send 50 usdc to Savings',
            'receive btc in Savings',
            'move eth to Savings',
        ]);
    });

    it('leaves the amount out when the wallet holds less than the example', () => {
        const smallUsdc = { ...usdc, fiatValue: new BigNumber(12) };
        const hints = buildSearchHints({ assets: [bitcoin, smallUsdc], accounts: [main, savings] });

        expect(hints).toContain('send usdc to Savings');
    });

    it('offers no stablecoin example when none is held', () => {
        const hints = buildSearchHints({ assets: [bitcoin, ether], accounts: [main, savings] });

        expect(hints).toEqual(['receive btc in Savings', 'move eth to Savings']);
    });

    it('does not move an asset to the only account that holds it', () => {
        const savedEther = { ...ether, holders: bitcoin.holders.slice(1) };
        const hints = buildSearchHints({ assets: [savedEther], accounts: [main, savings] });

        expect(hints).toContain('move eth to Main');
    });

    it('only offers what the command parser can read', () => {
        // The parser splits a command at its last " to ", so it cannot read this name.
        const roadToRiches = mockAccount(1, 'Road to riches');
        const accounts = [main, roadToRiches];
        const assets = [bitcoin, ether, usdc];
        const hints = buildSearchHints({ assets, accounts });

        expect(hints).toEqual(['receive btc', 'send eth']);
        hints.forEach(hint =>
            expect(parseSearchCommands({ query: hint, assets, accounts })).not.toHaveLength(0),
        );
    });

    it('offers nothing without assets', () => {
        expect(buildSearchHints({ assets: [], accounts: [main, savings] })).toEqual([]);
    });
});

describe('buildSearchGroups with hints', () => {
    const params = {
        assets: [bitcoin],
        accounts: [main, savings],
        pages: [],
        actions: [],
        ownAddresses: [],
        recentSearches: [],
        hints: ['receive btc in Savings'],
    };

    it('lists the hints last under an empty field', () => {
        const groups = buildSearchGroups({ ...params, query: '' });

        expect(groups.at(-1)).toEqual({
            id: 'hints',
            results: [
                {
                    kind: 'hint',
                    id: 'hint/receive btc in Savings',
                    query: 'receive btc in Savings',
                },
            ],
        });
    });

    it('shows no hints once something is typed', () => {
        const groups = buildSearchGroups({ ...params, query: 'btc' });

        expect(groups.map(({ id }) => id)).not.toContain('hints');
    });
});
