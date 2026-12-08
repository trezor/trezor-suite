import { fiatRatesInitialState, initialWalletSettingsState } from '@suite-common/wallet-core';
import { type CurrentRate, asTimestamp } from '@suite-common/wallet-types';
import { mockAccountToken, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { getFiatRateKey } from '@suite-common/wallet-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

import {
    type AssetPickerBalanceState,
    getAssetPickerCryptoAmount,
    selectAssetPickerFiatAmount,
} from './selectAssetPickerFiatAmount';
import { createAccountOption, createTokenOption } from './utils/assetOptions';

const symbol = asNetworkSymbol('btc');
const account = mockWalletAccount({ symbol, balance: '125000000' });
const state: AssetPickerBalanceState = {
    wallet: { settings: initialWalletSettingsState, fiat: fiatRatesInitialState },
};
const fiatRate: CurrentRate = {
    rate: 4,
    usdRate: 4,
    ticker: { symbol },
    lastTickerTimestamp: asTimestamp(1),
    lastSuccessfulFetchTimestamp: asTimestamp(1),
    isLoading: false,
    error: null,
};
const ratedState: AssetPickerBalanceState = {
    wallet: {
        ...state.wallet,
        fiat: {
            ...state.wallet.fiat,
            current: { [getFiatRateKey(symbol, 'usd')]: fiatRate },
        },
    },
};
const token = { ...mockAccountToken({ balance: '2' }), fiatRate, fiatValue: new BigNumber(8) };

describe('getAssetPickerCryptoAmount', () => {
    it('converts the native account balance from subunits', () => {
        expect(getAssetPickerCryptoAmount(createAccountOption(account))).toBe('1.25');
    });

    it('returns the token balance as is, including a missing one', () => {
        expect(getAssetPickerCryptoAmount(createTokenOption(account, token))).toBe('2');
        expect(
            getAssetPickerCryptoAmount(
                createTokenOption(account, { ...token, balance: undefined }),
            ),
        ).toBeUndefined();
    });
});

describe('selectAssetPickerFiatAmount', () => {
    it('converts the account balance once a rate is available and keeps the result stable', () => {
        const row = createAccountOption(account);
        expect(selectAssetPickerFiatAmount(state, row, '1.25')).toBeNull();

        const fiatAmount = selectAssetPickerFiatAmount(ratedState, row, '1.25');
        expect(fiatAmount?.toFixed()).toBe('5');
        expect(
            selectAssetPickerFiatAmount({ ...ratedState }, createAccountOption(account), '1.25'),
        ).toBe(fiatAmount);
    });

    it('returns the token fiat value only when the token has a positive numeric rate', () => {
        expect(
            selectAssetPickerFiatAmount(state, createTokenOption(account, token), '2')?.toFixed(),
        ).toBe('8');
        expect(
            selectAssetPickerFiatAmount(
                state,
                createTokenOption(account, { ...token, balance: '0', fiatRate: undefined }),
                '0',
            ),
        ).toBeNull();
        expect(
            selectAssetPickerFiatAmount(
                state,
                createTokenOption(account, {
                    ...token,
                    fiatRate: {
                        ...fiatRate,
                        rate: undefined,
                        usdRate: undefined,
                        error: 'Error: Missing token definition',
                    },
                    fiatValue: new BigNumber(0),
                }),
                '2',
            ),
        ).toBeNull();
        expect(
            selectAssetPickerFiatAmount(
                state,
                createTokenOption(account, {
                    ...token,
                    fiatRate: { ...fiatRate, rate: 0, usdRate: 0 },
                    fiatValue: new BigNumber(0),
                }),
                '2',
            ),
        ).toBeNull();
    });

    it('returns null without a crypto amount', () => {
        expect(
            selectAssetPickerFiatAmount(ratedState, createAccountOption(account), undefined),
        ).toBeNull();
        expect(
            selectAssetPickerFiatAmount(state, createTokenOption(account, token), undefined),
        ).toBeNull();
    });
});
