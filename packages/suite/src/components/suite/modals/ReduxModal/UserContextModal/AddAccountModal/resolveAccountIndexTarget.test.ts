import { type Account } from '@suite-common/wallet-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { resolveAccountIndexTarget } from './resolveAccountIndexTarget';

const DEVICE_STATE = 'state@device:1' as const;
const OTHER_DEVICE_STATE = 'state@other:1' as const;
const BTC = asNetworkSymbol('btc');
const ETH = asNetworkSymbol('eth');
const LTC = asNetworkSymbol('ltc');

const getMockAccount = (account: Partial<Account> = {}): Account =>
    ({
        deviceState: DEVICE_STATE,
        symbol: BTC,
        networkType: 'bitcoin',
        accountType: 'normal',
        index: 0,
        empty: false,
        visible: true,
        ...account,
    }) as Account;

const resolve = (accounts: Account[], accountIndex: number, symbol: Account['symbol'] = BTC) =>
    resolveAccountIndexTarget({
        accounts,
        deviceState: DEVICE_STATE,
        networkSymbol: symbol,
        accountType: 'normal',
        accountIndex,
    });

describe('resolveAccountIndexTarget', () => {
    it('shows the hidden account of the asked index', () => {
        const hidden = getMockAccount({ index: 1, empty: true, visible: false });

        expect(resolve([getMockAccount(), hidden], 1)).toEqual({ kind: 'show', account: hidden });
    });

    it('reports an account that is already shown', () => {
        const shown = getMockAccount({ index: 0 });

        expect(resolve([shown], 0)).toEqual({ kind: 'present', account: shown });
    });

    it('refuses an index past the first empty account outside EVM', () => {
        const accounts = [getMockAccount(), getMockAccount({ index: 1, empty: true })];

        expect(resolve(accounts, 2)).toEqual({
            kind: 'unavailable',
            message: 'MODAL_ADD_ACCOUNT_PREVIOUS_EMPTY',
        });
    });

    it('creates the next index on EVM, even after an empty account', () => {
        const accounts = [
            getMockAccount({ symbol: ETH, networkType: 'ethereum' }),
            getMockAccount({ symbol: ETH, networkType: 'ethereum', index: 1, empty: true }),
        ];

        expect(resolve(accounts, 2, ETH)).toEqual({ kind: 'create', earlierIndexes: [] });
    });

    it('creates the skipped numbers first when an EVM index is further ahead', () => {
        const accounts = [getMockAccount({ symbol: ETH, networkType: 'ethereum' })];

        expect(resolve(accounts, 3, ETH)).toEqual({ kind: 'create', earlierIndexes: [1, 2] });
    });

    it('fills a number missing in the middle on EVM', () => {
        const accounts = [
            getMockAccount({ symbol: ETH, networkType: 'ethereum' }),
            getMockAccount({ symbol: ETH, networkType: 'ethereum', index: 2 }),
        ];

        expect(resolve(accounts, 3, ETH)).toEqual({ kind: 'create', earlierIndexes: [1] });
    });

    it('ignores accounts of other devices, networks and account types', () => {
        const accounts = [
            getMockAccount({ deviceState: OTHER_DEVICE_STATE, index: 1 }),
            getMockAccount({ symbol: LTC, index: 1 }),
            getMockAccount({ accountType: 'taproot', index: 1 }),
        ];

        expect(resolve(accounts, 1)).toEqual({
            kind: 'unavailable',
            message: 'MODAL_ADD_ACCOUNT_NO_ACCOUNT',
        });
    });

    it('puts a missing device capability before everything else', () => {
        expect(
            resolveAccountIndexTarget({
                accounts: [getMockAccount()],
                deviceState: DEVICE_STATE,
                networkSymbol: BTC,
                accountType: 'normal',
                accountIndex: 0,
                unavailableCapability: 'update-required',
            }),
        ).toEqual({ kind: 'unavailable', message: 'TR_ACCOUNT_TYPE_UPDATE_REQUIRED' });
    });
});
