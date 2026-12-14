import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { type TokenAddress } from '@suite-common/tokens';
import { type NetworkFeature } from '@suite-common/wallet-config';
import { mockGetSupportedNetworks } from '@suite-common/wallet-config/mocks';
import {
    type Account,
    type CurrentRate,
    type RatesByKey,
    asTimestamp,
    createAccountKey,
} from '@suite-common/wallet-types';
import {
    mockAccountToken,
    mockSolanaStakingAccount,
    mockWalletAccount,
} from '@suite-common/wallet-types/mocks';
import type { AccountInfo } from '@trezor/connect';
import {
    type WalletAccountTransaction,
    asAccountDescriptor,
} from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import * as fixtures from './__fixtures__/accountUtils';
import {
    accountSearchFn,
    enhanceAddresses,
    findAccountAddressByPath,
    findAccountDevice,
    findAccountsByAddress,
    findTransactionSenderAccount,
    getAccountBalanceWithStaking,
    getAccountFiatBalance,
    getAccountIdentifier,
    getAccountSpecific,
    getAccountTypeDesc,
    getAccountTypeName,
    getAccountTypeTech,
    getBip43Type,
    getDirectRpcHistoryState,
    getFirmwareDescriptor,
    getHistoryCoveredSince,
    getNetworkAccountFeatures,
    getOlderHistoryFrom,
    getTotalFiatBalance,
    getUtxoFromSignedTransaction,
    getUtxoOutpoint,
    hasNetworkFeatures,
    haveTokenBalancesChanged,
    isAccountOutdated,
    isDirectRpcHistoryUnscanned,
    isTestnet,
    sortByBIP44AddressIndex,
    sortByCoin,
    substituteBip43Path,
} from './accountUtils';
import {
    convertAmountSubunitsToUnits,
    convertAmountUnitsToSubunits,
    formatNetworkAmount,
    networkAmountToSmallestUnit,
} from './amountUtils';
import { getFiatRateKey } from './fiatRatesUtils';

const supportedNetworks = mockGetSupportedNetworks();

const btcSymbol = asNetworkSymbol('btc');
const xrpSymbol = asNetworkSymbol('xrp');
const ethSymbol = asNetworkSymbol('eth');
const ltcSymbol = asNetworkSymbol('ltc');

describe('account utils', () => {
    fixtures.getUtxoFromSignedTransaction.forEach(f => {
        it(`getUtxoFromSignedTransaction: ${f.description}`, () => {
            // @ts-expect-error params are partial
            expect(getUtxoFromSignedTransaction(f.params)).toMatchObject(f.result);
        });
    });

    fixtures.sortByCoin.forEach(f => {
        it('accountUtils.sortByCoin', () => {
            const input = [...(f.accounts as Account[])];

            expect(sortByCoin(input, supportedNetworks)).toEqual(f.result);
            // The input array is not mutated.
            expect(input).toEqual(f.accounts);
        });
    });

    describe('getBip43Type', () => {
        fixtures.getBip43Type.forEach(f => {
            it(f.description, () => {
                // @ts-expect-error intentional invalid params
                const bip43 = getBip43Type(f.path);
                expect(bip43).toBe(f.result);
            });
        });
    });

    describe(substituteBip43Path.name, () => {
        fixtures.substituteBip43Path.forEach(f => {
            it(f.description, () => {
                expect(substituteBip43Path(f.pathTemplate, f.index)).toBe(f.result);
            });
        });
    });

    describe('slip25 account type copy', () => {
        const slip25Account = {
            path: "m/10025'/0'/i'/1'",
            accountType: 'coinjoin',
            networkType: 'bitcoin',
        } as const;

        it('is named Privacy', () => {
            expect(getAccountTypeName(slip25Account)).toBe('TR_ACCOUNT_TYPE_PRIVACY_NAME');
        });

        it('is described by the Privacy account description', () => {
            expect(getAccountTypeDesc(slip25Account)).toBe('TR_ACCOUNT_TYPE_SLIP25_DESC');
        });

        it('keeps its technical description', () => {
            expect(getAccountTypeTech(slip25Account.path)).toBe('TR_ACCOUNT_TYPE_SLIP25_TECH');
        });
    });

    it('format network amount', () => {
        expect(formatNetworkAmount('1', btcSymbol)).toEqual('0.00000001');
        expect(formatNetworkAmount('1', xrpSymbol)).toEqual('0.000001');
        expect(formatNetworkAmount('1', xrpSymbol, true)).toEqual('0.000001 XRP');
        expect(formatNetworkAmount('1', ethSymbol)).toEqual('0.000000000000000001');
        expect(formatNetworkAmount('1', btcSymbol, true)).toEqual('0.00000001 BTC');
        expect(formatNetworkAmount('1', btcSymbol, true, true)).toEqual('1 sat BTC');
        expect(formatNetworkAmount('', btcSymbol)).toEqual('0');
        expect(formatNetworkAmount('', btcSymbol, true)).toEqual('0 BTC');
        expect(formatNetworkAmount('', btcSymbol, true, true)).toEqual('0 sat BTC');
        expect(() => formatNetworkAmount('aaa', ethSymbol)).toThrow();
    });

    it('format amount to satoshi', () => {
        expect(networkAmountToSmallestUnit('0.00000001', btcSymbol)).toEqual('1');
        expect(networkAmountToSmallestUnit('0.000001', xrpSymbol)).toEqual('1');
        expect(networkAmountToSmallestUnit('0.000000000000000001', ethSymbol)).toEqual('1');
        expect(networkAmountToSmallestUnit('aaa', ethSymbol)).toEqual('-1');
    });

    it('findAccountDevice', () => {
        expect(
            findAccountDevice(
                mockWalletAccount({
                    deviceState: '1stTestnet@device_id:0',
                    descriptor: asAccountDescriptor(
                        'zpub6rszzdAK6RuafeRwyN8z1cgWcXCuKbLmjjfnrW4fWKtcoXQ8787214pNJjnBG5UATyghuNzjn6Lfp5k5xymrLFJnCy46bMYJPyZsbpFGagT',
                    ),
                    symbol: btcSymbol,
                }),
                [
                    mockSuiteDevice({
                        state: { staticSessionId: '1stTestnet@device_id:0' },
                    }),
                    mockSuiteDevice({
                        state: { staticSessionId: '1stTestnet@device_id:3' },
                    }),
                ],
            ),
        ).toEqual(
            mockSuiteDevice({
                state: { staticSessionId: '1stTestnet@device_id:0' },
            }),
        );
    });

    it('findAccountsByAddress matches an ethereum-style account by descriptor equality', () => {
        // Ethereum-style accounts have no `addresses` (used/unused/change) list,
        // so matching must fall back to comparing the address against the descriptor.
        const account = mockWalletAccount({
            symbol: ethSymbol,
            descriptor: asAccountDescriptor('0xAccountAddress'),
        });

        expect(findAccountsByAddress(ethSymbol, '0xAccountAddress', [account])).toEqual([account]);
        expect(findAccountsByAddress(ethSymbol, '0xOtherAddress', [account])).toEqual([]);
    });

    describe(findAccountAddressByPath.name, () => {
        const mockAddress = (address: string, path: string) => ({
            address,
            path,
            transfers: 0,
            balance: '0',
            sent: '0',
            received: '0',
        });
        const btcAccount = mockWalletAccount({
            symbol: btcSymbol,
            path: "m/84'/0'/0'",
            addresses: {
                unused: [mockAddress('bc1unused', "m/84'/0'/0'/0/0")],
                used: [mockAddress('bc1used', "m/84'/0'/0'/0/1")],
                change: [mockAddress('bc1change', "m/84'/0'/0'/1/0")],
            },
        });
        const ethAccount = mockWalletAccount({
            symbol: ethSymbol,
            path: "m/44'/60'/0'/0/0",
            descriptor: asAccountDescriptor('0xEthereumAddress'),
        });
        const accounts = [btcAccount, ethAccount];

        it.each([
            ["m/84'/0'/0'/0/0", 'bc1unused'],
            ["m/84'/0'/0'/0/1", 'bc1used'],
            ["m/84'/0'/0'/1/0", 'bc1change'],
        ])('finds the address at %s in the address list', (path, address) => {
            expect(findAccountAddressByPath(path, accounts)).toEqual({
                account: btcAccount,
                address,
            });
        });

        it('finds the descriptor of an account without an address list at the account path', () => {
            expect(findAccountAddressByPath("m/44'/60'/0'/0/0", accounts)).toEqual({
                account: ethAccount,
                address: '0xEthereumAddress',
            });
        });

        it('finds nothing for an unknown or a missing path', () => {
            expect(findAccountAddressByPath("m/84'/0'/0'/9/9", accounts)).toBeUndefined();
            expect(findAccountAddressByPath(undefined, accounts)).toBeUndefined();
        });
    });

    describe('findTransactionSenderAccount', () => {
        const senderAccount = mockWalletAccount({
            symbol: ethSymbol,
            descriptor: asAccountDescriptor('0xSender'),
        });
        const otherAccount = mockWalletAccount({
            symbol: ethSymbol,
            descriptor: asAccountDescriptor('0xOther'),
        });
        const accounts = [senderAccount, otherAccount];

        const mockTx = (vin: Array<{ addresses?: string[] }>) =>
            ({ symbol: ethSymbol, details: { vin } }) as unknown as Pick<
                WalletAccountTransaction,
                'details' | 'symbol'
            >;

        it('resolves the account owning the input address', () => {
            expect(
                findTransactionSenderAccount(mockTx([{ addresses: ['0xSender'] }]), accounts),
            ).toBe(senderAccount);
        });

        it('resolves the account owning every input of a multi-input transaction', () => {
            const tx = mockTx([{ addresses: ['0xSender'] }, { addresses: ['0xSender'] }]);
            expect(findTransactionSenderAccount(tx, accounts)).toBe(senderAccount);
        });

        it('returns undefined for an unknown sender', () => {
            expect(
                findTransactionSenderAccount(mockTx([{ addresses: ['0xExternal'] }]), accounts),
            ).toBeUndefined();
        });

        it('returns undefined when inputs belong to different known accounts', () => {
            const tx = mockTx([{ addresses: ['0xSender'] }, { addresses: ['0xOther'] }]);
            expect(findTransactionSenderAccount(tx, accounts)).toBeUndefined();
        });

        it('returns undefined when any input is unknown (multi-party transaction)', () => {
            const tx = mockTx([{ addresses: ['0xSender'] }, { addresses: ['0xExternal'] }]);
            expect(findTransactionSenderAccount(tx, accounts)).toBeUndefined();
        });

        it('returns undefined when an input has no addresses', () => {
            const tx = mockTx([{ addresses: ['0xSender'] }, {}]);
            expect(findTransactionSenderAccount(tx, accounts)).toBeUndefined();
        });

        it('returns undefined without inputs', () => {
            expect(findTransactionSenderAccount(mockTx([]), accounts)).toBeUndefined();
        });
    });

    it('getAccountKey', () => {
        expect(
            createAccountKey({
                accountDescriptor: asAccountDescriptor('descriptor'),
                networkSymbol: btcSymbol,
                deviceStaticSessionId: '1stTestnetAddress@device_id:0',
            }),
        ).toEqual('descriptor-btc-1stTestnetAddress@device_id:0');
    });

    it('createAccountKey throws when accountDescriptor contains "-"', () => {
        expect(() =>
            createAccountKey({
                accountDescriptor: asAccountDescriptor('btc-with-hyphen'),
                networkSymbol: btcSymbol,
                deviceStaticSessionId: '1stTestnetAddress@device_id:0',
            }),
        ).toThrow(/accountDescriptor must not contain '-'/);
    });

    it('createAccountKey throws when networkSymbol contains "-"', () => {
        expect(() =>
            createAccountKey({
                accountDescriptor: asAccountDescriptor('descriptor'),
                networkSymbol: asNetworkSymbol('btc-bogus'),
                deviceStaticSessionId: '1stTestnetAddress@device_id:0',
            }),
        ).toThrow(/networkSymbol must not contain '-'/);
    });

    it('createAccountKey throws when deviceStaticSessionId contains "-"', () => {
        expect(() =>
            createAccountKey({
                accountDescriptor: asAccountDescriptor('descriptor'),
                networkSymbol: btcSymbol,
                deviceStaticSessionId: 'session-with-hyphen@device:0',
            }),
        ).toThrow(/deviceStaticSessionId must not contain '-'/);
    });

    it('isTestnet', () => {
        expect(isTestnet(asNetworkSymbol('test'))).toEqual(true);
        expect(isTestnet(asNetworkSymbol('tsep'))).toEqual(true);
        expect(isTestnet(asNetworkSymbol('thod'))).toEqual(true);
        expect(isTestnet(asNetworkSymbol('txrp'))).toEqual(true);
        expect(isTestnet(asNetworkSymbol('txlm'))).toEqual(true);
        expect(isTestnet(btcSymbol)).toEqual(false);
        expect(isTestnet(ltcSymbol)).toEqual(false);
        expect(isTestnet(asNetworkSymbol('xlm'))).toEqual(false);
    });

    it('getAccountIdentifier', () => {
        expect(
            getAccountIdentifier(
                mockWalletAccount({
                    deviceState: '1stTestnet@device_id:0',
                    descriptor: asAccountDescriptor(
                        'zpub6rszzdAK6RuafeRwyN8z1cgWcXCuKbLmjjfnrW4fWKtcoXQ8787214pNJjnBG5UATyghuNzjn6Lfp5k5xymrLFJnCy46bMYJPyZsbpFGagT',
                    ),
                    symbol: btcSymbol,
                }),
            ),
        ).toEqual({
            descriptor:
                'zpub6rszzdAK6RuafeRwyN8z1cgWcXCuKbLmjjfnrW4fWKtcoXQ8787214pNJjnBG5UATyghuNzjn6Lfp5k5xymrLFJnCy46bMYJPyZsbpFGagT',
            symbol: 'btc',
            deviceState: '1stTestnet@device_id:0',
        });
    });

    it('accountSearchFn', () => {
        const btcAcc = mockWalletAccount({
            deviceState: '1stTestnet@device_id:0',
            descriptor: asAccountDescriptor(
                'zpub6rszzdAK6RuafeRwyN8z1cgWcXCuKbLmjjfnrW4fWKtcoXQ8787214pNJjnBG5UATyghuNzjn6Lfp5k5xymrLFJnCy46bMYJPyZsbpFGagT',
            ),
            symbol: btcSymbol,
            accountType: 'legacy',
            metadata: {
                key: 'xpub-foo-bar',
                1: {
                    fileName: '123',
                    aesKey: 'foo',
                },
            },
        });

        expect(accountSearchFn(btcAcc, 'btc', { accountLabel: '' })).toBe(true);
        expect(
            accountSearchFn(btcAcc, '', {
                coinsFilter: btcSymbol,
                accountLabel: '',
            }),
        ).toBe(true);
        expect(
            accountSearchFn(
                btcAcc,
                'zpub6rszzdAK6RuafeRwyN8z1cgWcXCuKbLmjjfnrW4fWKtcoXQ8787214pNJjnBG5UATyghuNzjn6Lfp5k5xymrLFJnCy46bMYJPyZsbpFGagT',
                { coinsFilter: btcSymbol, accountLabel: '' },
            ),
        ).toBe(true);
        expect(
            accountSearchFn(btcAcc, '', {
                coinsFilter: ltcSymbol,
                accountLabel: '',
            }),
        ).toBe(false);
        expect(accountSearchFn(btcAcc, 'bitcoin', { accountLabel: '' })).toBe(true);
        expect(accountSearchFn(btcAcc, 'legacy', { accountLabel: '' })).toBe(true);
        expect(accountSearchFn(btcAcc, 'bitco', { accountLabel: '' })).toBe(true);
        expect(accountSearchFn(btcAcc, 'ltc', { accountLabel: '' })).toBe(false);
        expect(accountSearchFn(btcAcc, 'litecoin', { accountLabel: '' })).toBe(false);
        expect(accountSearchFn(btcAcc, 'meow', { accountLabel: 'meow' })).toBe(true);
        expect(
            accountSearchFn(btcAcc, 'wuff', {
                accountLabel: 'wuff',
            }),
        ).toBe(true);
        expect(accountSearchFn(btcAcc, 'meo', { accountLabel: 'meow' })).toBe(true);
        expect(accountSearchFn(btcAcc, 'eow', { accountLabel: 'meow' })).toBe(true);
        expect(accountSearchFn(btcAcc, 'MEOW', { accountLabel: 'meow' })).toBe(true);
        expect(accountSearchFn(btcAcc, 'wuff', { accountLabel: '' })).toBe(false);
        expect(
            accountSearchFn(
                btcAcc,
                'zpub6rszzdAK6RuafeRwyN8z1cgWcXCuKbLmjjfnrW4fWKtcoXQ8787214pNJjnBG5UATyghuNzjn6Lfp5k5xymrLFJnCy46bMYJPyZsbpFGagT',
                { accountLabel: '' },
            ),
        ).toBe(true);
        expect(accountSearchFn(btcAcc, '#1', { accountLabel: 'Bitcoin #1' })).toBe(true);
    });

    it('accountSearchFn matches displayed account type name', () => {
        const segwitAcc = mockWalletAccount({
            symbol: btcSymbol,
            accountType: 'segwit',
        });

        // Matched only via the displayed name, the raw account type key alone would not match.
        expect(
            accountSearchFn(segwitAcc, 'legacy segwit', {
                accountLabel: '',
                accountTypeName: 'Legacy SegWit',
            }),
        ).toBe(true);
        expect(
            accountSearchFn(segwitAcc, 'legacy', {
                accountLabel: '',
                accountTypeName: 'Legacy SegWit',
            }),
        ).toBe(true);
        expect(
            accountSearchFn(segwitAcc, 'LEGACY SEGWIT', {
                accountLabel: '',
                accountTypeName: 'Legacy SegWit',
            }),
        ).toBe(true);
        expect(accountSearchFn(segwitAcc, 'legacy segwit', { accountLabel: '' })).toBe(false);
        expect(
            accountSearchFn(segwitAcc, 'taproot', {
                accountLabel: '',
                accountTypeName: 'Legacy SegWit',
            }),
        ).toBe(false);
    });

    it('accountSearchFn matches network display symbol', () => {
        const baseAcc = mockWalletAccount({ symbol: asNetworkSymbol('base') });
        const arcAcc = mockWalletAccount({ symbol: asNetworkSymbol('arc') });
        const btcAcc = mockWalletAccount({ symbol: btcSymbol });

        expect(accountSearchFn(baseAcc, 'eth', { accountLabel: '' })).toBe(true);
        expect(accountSearchFn(arcAcc, 'usdc', { accountLabel: '' })).toBe(true);
        expect(accountSearchFn(arcAcc, 'USDC', { accountLabel: '' })).toBe(true);
        expect(accountSearchFn(btcAcc, 'eth', { accountLabel: '' })).toBe(false);
    });

    it('accountSearchFn empty tokens', () => {
        const ethAcc = mockWalletAccount({
            symbol: ethSymbol,
            tokens: [
                mockAccountToken({ balance: '0.000069', name: 'test' }),
                mockAccountToken({ balance: '0.0', name: 'test2' }),
            ],
        });

        expect(accountSearchFn(ethAcc, 'test', { accountLabel: '' })).toBe(true);
        expect(accountSearchFn(ethAcc, 'test2', { accountLabel: '' })).toBe(false);
    });

    it('accountSearchFn empty tokens pepe-like', () => {
        const ethAcc = mockWalletAccount({
            symbol: ethSymbol,
            tokens: [
                mockAccountToken({ balance: '0.000069', name: 'test' }),
                mockAccountToken({ balance: '0.0', name: 'pepe' }),
            ],
        });

        expect(accountSearchFn(ethAcc, 'test', { accountLabel: '' })).toBe(true);
        expect(accountSearchFn(ethAcc, 'pepe', { accountLabel: '' })).toBe(false);
    });

    it('accountSearchFn hidden tokens excluded via searchableTokens', () => {
        const shownToken = mockAccountToken({ balance: '0.000069', name: 'shown' });
        const hiddenToken = mockAccountToken({ balance: '1.0', name: 'hidden-spam' });
        const ethAcc = mockWalletAccount({
            symbol: ethSymbol,
            tokens: [shownToken, hiddenToken],
        });

        expect(accountSearchFn(ethAcc, 'hidden-spam', { accountLabel: '' })).toBe(true);
        expect(
            accountSearchFn(ethAcc, 'hidden-spam', {
                accountLabel: '',
                searchableTokens: [shownToken],
            }),
        ).toBe(false);
        expect(
            accountSearchFn(ethAcc, 'shown', {
                accountLabel: '',
                searchableTokens: [shownToken],
            }),
        ).toBe(true);
    });

    it('getNetworkAccountFeatures', () => {
        const btcAcc = mockWalletAccount({ symbol: btcSymbol });
        const btcTaprootAcc = mockWalletAccount({
            symbol: btcSymbol,
            accountType: 'taproot',
        });
        const btcLegacy = mockWalletAccount({
            symbol: btcSymbol,
            accountType: 'legacy',
        });
        const ethAcc = mockWalletAccount({ symbol: ethSymbol });
        const coinjoinAcc = mockWalletAccount({
            symbol: asNetworkSymbol('regtest'),
            accountType: 'coinjoin',
        });

        expect(getNetworkAccountFeatures(btcAcc)).toEqual([
            'rbf',
            'sign-verify',
            'amount-unit',
            'graph',
        ] satisfies NetworkFeature[]);
        expect(getNetworkAccountFeatures(btcTaprootAcc)).toEqual(['rbf', 'amount-unit']);
        expect(getNetworkAccountFeatures(ethAcc)).toEqual([
            'rbf',
            'sign-verify',
            'tokens',
            'nfts',
            'coin-definitions',
            'nft-definitions',
            'staking',
            'eip1559',
            'mev-protection',
            'graph',
        ]);
        expect(getNetworkAccountFeatures(coinjoinAcc)).toEqual(['rbf', 'amount-unit']);
        // when account does not have features defined, take them from root network object
        expect(getNetworkAccountFeatures(btcLegacy)).toEqual(getNetworkAccountFeatures(btcAcc));
    });

    it('hasNetworkFeatures', () => {
        const btcAcc = mockWalletAccount({ symbol: btcSymbol });

        const ethAcc = mockWalletAccount({ symbol: ethSymbol });

        expect(hasNetworkFeatures(btcAcc, 'amount-unit')).toEqual(true);
        expect(hasNetworkFeatures(btcAcc, ['amount-unit', 'sign-verify'])).toEqual(true);
        expect(hasNetworkFeatures(ethAcc, 'tokens')).toEqual(true);
        expect(hasNetworkFeatures(ethAcc, 'amount-unit')).toEqual(false);
        expect(hasNetworkFeatures(ethAcc, ['amount-unit', 'sign-verify'])).toEqual(false);
        expect(hasNetworkFeatures(ethAcc, ['tokens', 'rbf'])).toEqual(true);
    });

    it('getUtxoOutpoint', () => {
        expect(
            getUtxoOutpoint({
                txid: '0dac366fd8a67b2a89fbb0d31086e7acded7a5bbf9ef9daa935bc873229ef5b5',
                vout: 1,
            }),
        ).toEqual('b5f59e2273c85b93aa9deff9bba5d7deace78610d3b0fb892a7ba6d86f36ac0d01000000');
    });

    it('sortByBIP44AddressIndex', () => {
        const path = 'm/1234';
        type Entry = { address: string; path: string };
        // @ts-expect-error: indexing with noUncheckedIndexedAccess
        const [a, b, c, d, e, f]: [Entry, Entry, Entry, Entry, Entry, Entry] = [
            'a',
            'b',
            'c',
            'd',
            'e',
            'f',
        ].map((address, i) => ({
            address,
            path: `${path}/${i}`,
        }));
        expect(sortByBIP44AddressIndex(path, [a, b, c, d, e, f])).toEqual([a, b, c, d, e, f]);
        expect(sortByBIP44AddressIndex(path, [f, e, d, c, b, a])).toEqual([a, b, c, d, e, f]);
        expect(sortByBIP44AddressIndex(path, [e, c, b, a, f, d])).toEqual([a, b, c, d, e, f]);
        expect(sortByBIP44AddressIndex(path, [b, c, a, f, d, e])).toEqual([a, b, c, d, e, f]);
    });

    it('enhanceAddresses: count transfers from pending txs', () => {
        const getAddr = (address: string, transfers: number) => ({ address, transfers });
        const getTx = (blockHeight: number, vinaddr: string, voutaddr: string) => ({
            blockHeight,
            details: {
                vin: [{ addresses: [vinaddr] }],
                vout: [{ addresses: [voutaddr] }],
            },
        });

        const account: any = { networkType: 'bitcoin' };
        const accountInfo: any = {
            addresses: {
                change: [getAddr('A', 1), getAddr('B', 0)],
            },
            history: { transactions: [getTx(1, 'A', 'C'), getTx(1, 'C', 'B')] },
            page: { index: 1 },
        };

        // no pending tx, addresses just copied from accountInfo to account
        account.addresses = enhanceAddresses(accountInfo, account);
        expect(account.addresses.change).toEqual([getAddr('A', 1), getAddr('B', 0)]);

        // pending tx with B, so B has now transfers 1
        accountInfo.history.transactions[1].blockHeight = 0;
        account.addresses = enhanceAddresses(accountInfo, account);
        expect(account.addresses.change).toEqual([getAddr('A', 1), getAddr('B', 1)]);

        // accountInfo with page index <> 1 without txs, preserve addresses and transfers
        accountInfo.page.index = 2;
        accountInfo.history.transactions = [];
        account.addresses = enhanceAddresses(accountInfo, account);
        expect(account.addresses.change).toEqual([getAddr('A', 1), getAddr('B', 1)]);

        // accountInfo with page index 1 without txs, so B has now transfers 0
        accountInfo.page.index = 1;
        account.addresses = enhanceAddresses(accountInfo, account);
        expect(account.addresses.change).toEqual([getAddr('A', 1), getAddr('B', 0)]);

        // no addresses in accountInfo, so no addresses in account
        accountInfo.addresses.change = [];
        account.addresses = enhanceAddresses(accountInfo, account);
        expect(account.addresses.change).toEqual([]);
    });

    it('enhanceAddresses: count each pending tx once per address', () => {
        const getAddr = (address: string, transfers: number) => ({ address, transfers });
        const account: Pick<Account, 'networkType' | 'index' | 'addresses'> = {
            networkType: 'bitcoin',
            index: 0,
            addresses: undefined,
        };
        const accountInfo = {
            addresses: {
                change: [getAddr('A', 0), getAddr('B', 0), getAddr('C', 0)],
            },
            history: {
                transactions: [
                    // A is in an input and twice in the outputs of one tx
                    {
                        blockHeight: 0,
                        details: {
                            vin: [{ addresses: ['A'] }, {}],
                            vout: [{ addresses: ['A', 'B'] }, { addresses: ['A'] }],
                        },
                    },
                    { blockHeight: -1, details: { vin: [{ addresses: ['B', 'B'] }], vout: [] } },
                    // confirmed, not counted
                    { blockHeight: 1, details: { vin: [{ addresses: ['C'] }], vout: [] } },
                ],
            },
            page: { index: 1 },
        } as Partial<AccountInfo> as AccountInfo;

        expect(enhanceAddresses(accountInfo, account)?.change).toEqual([
            getAddr('A', 1),
            getAddr('B', 2),
            getAddr('C', 0),
        ]);
    });
});

describe(haveTokenBalancesChanged.name, () => {
    const contract = '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48';
    const fresh = (balance: string) => ({
        standard: 'ERC20' as const,
        contract: contract.toLowerCase(),
        balance,
        decimals: 6,
    });
    const stored = (balance: string) => mockAccountToken({ contract, decimals: 6, balance });

    it('is unchanged when both sides are empty', () => {
        expect(haveTokenBalancesChanged(undefined, undefined)).toBe(false);
        expect(haveTokenBalancesChanged([], [])).toBe(false);
    });

    it('compares fresh subunit balances against stored unit balances', () => {
        expect(haveTokenBalancesChanged([fresh('1500000')], [stored('1.5')])).toBe(false);
        expect(haveTokenBalancesChanged([fresh('1500001')], [stored('1.5')])).toBe(true);
    });

    it('matches contracts regardless of case', () => {
        expect(haveTokenBalancesChanged([{ ...fresh('1500000'), contract }], [stored('1.5')])).toBe(
            false,
        );
    });

    it('reports a fresh token the account does not know', () => {
        expect(haveTokenBalancesChanged([fresh('1')], [])).toBe(true);
    });

    it('reports a held token that is no longer listed', () => {
        expect(haveTokenBalancesChanged([], [stored('1.5')])).toBe(true);
    });

    it('ignores a stored token at zero that is no longer listed', () => {
        expect(haveTokenBalancesChanged([], [stored('0')])).toBe(false);
    });
});

describe(getOlderHistoryFrom.name, () => {
    it('reads the next step back on a direct-RPC account', () => {
        const account: Account = {
            ...mockWalletAccount({ symbol: ethSymbol }, { misc: { olderHistoryFrom: 1000 } }),
            backendType: 'evm-rpc',
        };

        expect(getOlderHistoryFrom(account)).toBe(1000);
    });

    it('offers nothing on a backend that serves the whole history', () => {
        const account: Account = {
            ...mockWalletAccount({ symbol: ethSymbol }, { misc: { olderHistoryFrom: 1000 } }),
            backendType: 'blockbook',
        };

        expect(getOlderHistoryFrom(account)).toBeUndefined();
    });
});

describe(getHistoryCoveredSince.name, () => {
    it('reads how far back a direct-RPC scan reaches', () => {
        const account: Account = {
            ...mockWalletAccount(
                { symbol: ethSymbol },
                { misc: { historyCoveredSince: 1_700_000_000 } },
            ),
            backendType: 'evm-rpc',
        };

        expect(getHistoryCoveredSince(account)).toBe(1_700_000_000);
    });

    it('is undefined on a backend that serves the whole history', () => {
        const account: Account = {
            ...mockWalletAccount(
                { symbol: ethSymbol },
                { misc: { historyCoveredSince: 1_700_000_000 } },
            ),
            backendType: 'blockbook',
        };

        expect(getHistoryCoveredSince(account)).toBeUndefined();
    });
});

describe(isDirectRpcHistoryUnscanned.name, () => {
    const withHistory = (backendType: 'evm-rpc' | 'blockbook', total: number): Account => ({
        ...mockWalletAccount({ symbol: ethSymbol, history: { total, unconfirmed: 0 } }),
        backendType,
    });

    it('is true until a direct-RPC backend has scanned the account', () => {
        expect(isDirectRpcHistoryUnscanned(withHistory('evm-rpc', -1))).toBe(true);
        expect(isDirectRpcHistoryUnscanned(withHistory('evm-rpc', 0))).toBe(false);
    });

    it('ignores backends that report a real count', () => {
        expect(isDirectRpcHistoryUnscanned(withHistory('blockbook', -1))).toBe(false);
    });
});

describe(getDirectRpcHistoryState.name, () => {
    const withHistory = (
        backendType: 'evm-rpc' | 'blockbook',
        total: number,
        olderHistoryFrom?: number,
    ): Account => ({
        ...mockWalletAccount(
            { symbol: ethSymbol, history: { total, unconfirmed: 0 } },
            { misc: { olderHistoryFrom } },
        ),
        backendType,
    });

    it('is unscanned until a direct-RPC backend has looked at the history once', () => {
        expect(getDirectRpcHistoryState(withHistory('evm-rpc', -1))).toBe('unscanned');
    });

    it('reports an empty recent window while older history is still reachable', () => {
        expect(getDirectRpcHistoryState(withHistory('evm-rpc', 0, 1000))).toBe('recentWindowEmpty');
    });

    it('is not an empty window while the scanned range holds transactions, loaded or not', () => {
        expect(getDirectRpcHistoryState(withHistory('evm-rpc', 3, 1000))).toBeUndefined();
    });

    it('is nothing special for a backend that serves the whole history', () => {
        expect(getDirectRpcHistoryState(withHistory('blockbook', 0))).toBeUndefined();
    });
});

describe(isAccountOutdated.name, () => {
    it('detects a changed external stake balance in the same epoch', () => {
        const account = mockSolanaStakingAccount('everstakeAndExternal');
        const externalStakes = account.misc?.solExternalStakingAccounts ?? [];
        expect(externalStakes).toHaveLength(2);

        expect(
            isAccountOutdated(account, {
                ...account,
                misc: {
                    ...account.misc,
                    solExternalStakingAccounts: externalStakes.map(stake => ({
                        ...stake,
                        stake: '1',
                    })),
                },
            }),
        ).toBe(true);
    });

    it('ignores reordered Solana stake accounts while still detecting changed balances', () => {
        const account = mockSolanaStakingAccount('mixed');
        const stakes = account.misc?.solStakingAccounts ?? [];
        expect(stakes.length).toBeGreaterThan(1);
        const reordered = [...stakes].reverse();
        const changed = reordered.map((stake, index) =>
            index === 0 ? { ...stake, stake: '1' } : stake,
        );

        expect(
            isAccountOutdated(account, {
                ...account,
                misc: { ...account.misc, solStakingAccounts: reordered },
            }),
        ).toBe(false);
        expect(
            isAccountOutdated(account, {
                ...account,
                misc: { ...account.misc, solStakingAccounts: changed },
            }),
        ).toBe(true);
    });

    it('refreshes withdrawn Solana stake even when epoch and wallet history are unchanged', () => {
        const account = mockSolanaStakingAccount('deactivated');
        const freshInfo = { ...account, misc: { ...account.misc, solStakingAccounts: [] } };

        expect(isAccountOutdated(account, account)).toBe(false);
        expect(isAccountOutdated(account, freshInfo)).toBe(true);
        const withoutStakeSnapshot = { ...account, misc: { solEpoch: account.misc?.solEpoch } };
        expect(isAccountOutdated(account, withoutStakeSnapshot)).toBe(false);
        expect(isAccountOutdated(withoutStakeSnapshot, freshInfo)).toBe(false);
    });

    fixtures.isAccountOutdated.forEach(f => {
        it(f.description, () => {
            expect(isAccountOutdated(f.account, f.freshInfo)).toBe(f.result);
        });
    });
});

describe(getAccountSpecific.name, () => {
    fixtures.getAccountSpecific.forEach(f => {
        it(f.description, () => {
            expect(getAccountSpecific(f.params)).toEqual(f.result);
        });
    });
});

describe(convertAmountUnitsToSubunits.name, () => {
    it('converts BTC->Sats', () => {
        expect(convertAmountUnitsToSubunits('1', 8)).toEqual(String(100_000_000));
    });
});

describe(convertAmountSubunitsToUnits.name, () => {
    it('converts Sats->BTC', () => {
        expect(convertAmountSubunitsToUnits('1', 8)).toEqual('0.00000001');
    });
});

describe(getFirmwareDescriptor.name, () => {
    it('appends the checksum only when asked for and when the account has one', () => {
        const descriptor = asAccountDescriptor("tr([71d98c03/86'/0'/0']xpub6CXYp/<0;1>/*)");
        const firmwareDescriptor = 'tr([71d98c03/86h/0h/0h]xpub6CXYp/<0;1>/*)';
        const account = { descriptor, descriptorChecksum: 'gvfjd7ak' };

        expect(getFirmwareDescriptor(account)).toEqual(firmwareDescriptor);
        expect(getFirmwareDescriptor(account, { withChecksum: true })).toEqual(
            `${firmwareDescriptor}#gvfjd7ak`,
        );
        expect(getFirmwareDescriptor({ descriptor }, { withChecksum: true })).toEqual(
            firmwareDescriptor,
        );
    });
});

describe(getAccountBalanceWithStaking.name, () => {
    it('adds the staking balance in the smallest unit to the formatted balance', () => {
        expect(
            getAccountBalanceWithStaking({
                account: { symbol: ethSymbol, formattedBalance: '1.5' },
                stakingBalance: '2050000000000000000',
            }),
        ).toBe('3.55');
    });

    it('keeps the formatted balance as it is without staking, its reserve included', () => {
        expect(
            getAccountBalanceWithStaking({
                account: { symbol: asNetworkSymbol('xrp'), formattedBalance: '3.11' },
                stakingBalance: '0',
            }),
        ).toBe('3.11');
    });
});

describe(getAccountFiatBalance.name, () => {
    const usdt = '0xdac17f958d2ee523a2206206994597c13d831ec7' as TokenAddress;
    const account = mockWalletAccount({
        symbol: ethSymbol,
        formattedBalance: '1.5',
        tokens: [mockAccountToken({ contract: usdt, balance: '250' })],
    });
    const createRate = (rate: number): CurrentRate => ({
        ticker: { symbol: ethSymbol },
        rate,
        usdRate: rate,
        lastTickerTimestamp: asTimestamp(0),
        lastSuccessfulFetchTimestamp: asTimestamp(0),
        isLoading: false,
        error: null,
    });
    const rates: RatesByKey = {
        [getFiatRateKey(ethSymbol, 'usd')]: createRate(2000),
        [getFiatRateKey(ethSymbol, 'usd', usdt)]: createRate(1),
    };

    it('adds the native token, its tokens and the staking balance it is given', () => {
        expect(
            getAccountFiatBalance({
                account,
                baseCurrencyCode: 'usd',
                rates,
                stakingBalance: '2050000000000000000',
            })?.toFixed(),
        ).toBe('7350');
    });

    it('leaves staking out when no staking balance is given', () => {
        expect(getAccountFiatBalance({ account, baseCurrencyCode: 'usd', rates })?.toFixed()).toBe(
            '3250',
        );
    });

    it('is null without the native token rate', () => {
        expect(getAccountFiatBalance({ account, baseCurrencyCode: 'usd', rates: {} })).toBeNull();
    });

    describe('without a native quote', () => {
        const vaultShare = '0x0000000000000000000000000000000000000001' as TokenAddress;
        const vaultAccount = mockWalletAccount({
            symbol: ethSymbol,
            formattedBalance: '0',
            tokens: [mockAccountToken({ contract: vaultShare, balance: '100' })],
        });
        const vaultRates: RatesByKey = {
            [getFiatRateKey(ethSymbol, 'usd', vaultShare)]: createRate(1.03),
        };

        it('keeps priced shares in an account and its total when native and staking balances are zero', () => {
            expect(
                getAccountFiatBalance({
                    account: vaultAccount,
                    baseCurrencyCode: 'usd',
                    rates: vaultRates,
                })?.toFixed(),
            ).toBe('103');
            expect(
                getTotalFiatBalance({
                    deviceAccounts: [vaultAccount],
                    baseCurrencyCode: 'usd',
                    rates: vaultRates,
                    stakingBalances: { [vaultAccount.key]: '0' },
                }).toFixed(),
            ).toBe('103');
        });

        it('remains unknown for a positive unpriced native or staking balance', () => {
            expect(
                getAccountFiatBalance({
                    account: { ...vaultAccount, formattedBalance: '1' },
                    baseCurrencyCode: 'usd',
                    rates: vaultRates,
                }),
            ).toBeNull();
            expect(
                getAccountFiatBalance({
                    account: vaultAccount,
                    baseCurrencyCode: 'usd',
                    rates: vaultRates,
                    stakingBalance: '1',
                }),
            ).toBeNull();
        });

        it('remains unknown without included, priced tokens', () => {
            expect(
                getAccountFiatBalance({
                    account: vaultAccount,
                    baseCurrencyCode: 'usd',
                    rates: vaultRates,
                    shouldIncludeTokens: false,
                }),
            ).toBeNull();
            expect(
                getAccountFiatBalance({
                    account: vaultAccount,
                    baseCurrencyCode: 'usd',
                    rates: {},
                }),
            ).toBeNull();
        });
    });

    it('gives each account of a total its own staking balance by key', () => {
        const other = mockWalletAccount({
            symbol: ethSymbol,
            descriptor: asAccountDescriptor('other'),
            formattedBalance: '1',
        });

        expect(
            getTotalFiatBalance({
                deviceAccounts: [account, other],
                baseCurrencyCode: 'usd',
                rates,
                stakingBalances: { [other.key]: '1000000000000000000' },
            }).toFixed(),
        ).toBe('7250');
    });
});
