import { toTokenAddress } from '@suite-common/tokens';
import { mockAccountToken } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    type ReceivingAccount,
    findOtherNetworksHoldingAsset,
    getMissingNetworkSymbols,
    getReceiveNotices,
    isReceiveBlocked,
    matchesReceiveSearch,
} from './receiveNotices';

const BTC = asNetworkSymbol('btc');
const ETH = asNetworkSymbol('eth');
const BASE = asNetworkSymbol('base');
const SOL = asNetworkSymbol('sol');
const XLM = asNetworkSymbol('xlm');

const USDC_ISSUER = toTokenAddress('USDC-GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN');

const SEGWIT_PATH = "m/84'/0'/0'";

const usedAccount: ReceivingAccount = {
    empty: false,
    accountType: 'normal',
    path: SEGWIT_PATH,
    tokens: [],
};

describe(getReceiveNotices.name, () => {
    it('always names the network first', () => {
        const [first, ...rest] = getReceiveNotices({
            networkType: 'ethereum',
            contractAddress: undefined,
            account: usedAccount,
            addressTypeCount: 1,
            otherNetworkSymbols: [],
        });

        expect(first).toEqual({ kind: 'onlyThisNetwork' });
        expect(rest).toEqual([]);
    });

    it('lists the other networks the same asset is held on', () => {
        expect(
            getReceiveNotices({
                networkType: 'ethereum',
                contractAddress: toTokenAddress('0xa0b8'),
                account: usedAccount,
                addressTypeCount: 1,
                otherNetworkSymbols: [BASE, SOL],
            }),
        ).toContainEqual({ kind: 'alsoOnOtherNetworks', networkSymbols: [BASE, SOL] });
    });

    it('names the address type only when a bitcoin account holds several', () => {
        const params = {
            networkType: 'bitcoin',
            contractAddress: undefined,
            account: usedAccount,
            otherNetworkSymbols: [],
        } as const;

        expect(getReceiveNotices({ ...params, addressTypeCount: 2 })).toContainEqual({
            kind: 'addressType',
            accountType: 'normal',
            path: SEGWIT_PATH,
        });
        expect(getReceiveNotices({ ...params, addressTypeCount: 1 })).toEqual([
            { kind: 'onlyThisNetwork' },
        ]);
    });

    it('blocks a Stellar asset the account has no trustline for', () => {
        const notices = getReceiveNotices({
            networkType: 'stellar',
            contractAddress: USDC_ISSUER,
            account: usedAccount,
            addressTypeCount: 1,
            otherNetworkSymbols: [],
        });

        expect(notices).toContainEqual({ kind: 'trustlineMissing' });
        expect(isReceiveBlocked(notices)).toBe(true);
    });

    it('lets a Stellar asset through once the account lists it, even at zero', () => {
        const notices = getReceiveNotices({
            networkType: 'stellar',
            contractAddress: USDC_ISSUER,
            account: {
                ...usedAccount,
                tokens: [mockAccountToken({ contract: USDC_ISSUER, balance: '0' })],
            },
            addressTypeCount: 1,
            otherNetworkSymbols: [],
        });

        expect(isReceiveBlocked(notices)).toBe(false);
    });

    it.each(['stellar', 'ripple'] as const)(
        'states the minimum first payment of an unused %s account',
        networkType => {
            const params = {
                networkType,
                contractAddress: undefined,
                addressTypeCount: 1,
                otherNetworkSymbols: [],
            };

            expect(
                getReceiveNotices({ ...params, account: { ...usedAccount, empty: true } }),
            ).toContainEqual({ kind: 'activationMinimum', amount: '1' });
            expect(getReceiveNotices({ ...params, account: usedAccount })).toEqual([
                { kind: 'onlyThisNetwork' },
            ]);
        },
    );

    it('asks no minimum on networks without account activation', () => {
        expect(
            getReceiveNotices({
                networkType: 'ethereum',
                contractAddress: undefined,
                account: { ...usedAccount, empty: true },
                addressTypeCount: 1,
                otherNetworkSymbols: [],
            }),
        ).toEqual([{ kind: 'onlyThisNetwork' }]);
    });
});

describe(findOtherNetworksHoldingAsset.name, () => {
    const holdings = [
        { networkSymbol: ETH, symbol: 'USDC' },
        { networkSymbol: BASE, symbol: 'usdc' },
        { networkSymbol: BASE, symbol: 'USDC' },
        { networkSymbol: SOL, symbol: 'USDT' },
        { networkSymbol: BTC, symbol: 'BTC' },
    ];

    it('finds each other network once, whatever the case of the symbol', () => {
        expect(
            findOtherNetworksHoldingAsset({
                holdings,
                asset: { networkSymbol: ETH, symbol: 'USDC' },
            }),
        ).toEqual([BASE]);
    });

    it('finds nothing for an asset held on one network', () => {
        expect(
            findOtherNetworksHoldingAsset({
                holdings,
                asset: { networkSymbol: BTC, symbol: 'BTC' },
            }),
        ).toEqual([]);
    });
});

describe(getMissingNetworkSymbols.name, () => {
    it('keeps the order of the enabled networks and leaves out those the account has', () => {
        expect(
            getMissingNetworkSymbols({
                enabledNetworkSymbols: [BTC, ETH, BASE, SOL, XLM],
                accountNetworkSymbols: [ETH, BTC],
            }),
        ).toEqual([BASE, SOL, XLM]);
    });
});

describe(matchesReceiveSearch.name, () => {
    it('matches everything on an empty query', () => {
        expect(matchesReceiveSearch('  ', ['Bitcoin'])).toBe(true);
    });

    it('matches any of the names, ignoring case and missing names', () => {
        expect(matchesReceiveSearch('bas', ['USD Coin', undefined, 'Base'])).toBe(true);
        expect(matchesReceiveSearch('sol', ['USD Coin', 'Base'])).toBe(false);
    });
});
