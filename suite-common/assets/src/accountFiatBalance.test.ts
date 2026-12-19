import { mockStakingState } from '@suite-common/earn-staking/mocks';
import { mockNetworksState } from '@suite-common/networks/mocks';
import { toTokenAddress } from '@suite-common/tokens';
import {
    fiatRatesInitialState,
    initialWalletSettingsState,
    selectEvmAccountFailedNetworks,
} from '@suite-common/wallet-core';
import { mockStakeRootState } from '@suite-common/wallet-core/mocks';
import { asTimestamp } from '@suite-common/wallet-types';
import { mockAccountToken, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { getFiatRateKey } from '@suite-common/wallet-utils';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';

import { selectEvmAccountFiatBalance } from './accountFiatBalance';

const setup = ({ polygonBalance = '2' } = {}) => {
    const eth = asNetworkSymbol('eth');
    const pol = asNetworkSymbol('pol');
    const descriptor = asAccountDescriptor('0x0000000000000000000000000000000000000001');
    const contract = toTokenAddress('0x0000000000000000000000000000000000000002');
    const ethereum = mockWalletAccount({
        descriptor,
        symbol: eth,
        formattedBalance: '1',
        tokens: [mockAccountToken({ contract, balance: '3' })],
    });
    const polygon = mockWalletAccount({
        descriptor,
        symbol: pol,
        formattedBalance: polygonBalance,
        tokens: [mockAccountToken({ contract, balance: '100' })],
    });
    const other = mockWalletAccount({ symbol: eth, index: 1, formattedBalance: '10' });
    const empty = mockWalletAccount({ symbol: pol, index: 2, empty: true });
    const base = mockStakeRootState({ accounts: [ethereum, polygon, other, empty] });
    const rate = (symbol: NetworkSymbol, value: number) => ({
        rate: value,
        usdRate: value,
        lastTickerTimestamp: asTimestamp(0),
        lastSuccessfulFetchTimestamp: asTimestamp(0),
        isLoading: false,
        error: null,
        ticker: { symbol },
    });
    const coin = { data: [contract], hide: [], show: [], error: false, isLoading: false };
    const state = {
        ...base,
        networks: mockNetworksState([eth, pol]),
        wallet: {
            ...base.wallet,
            settings: {
                ...initialWalletSettingsState,
                enabledNetworks: [eth, pol],
            },
            fiat: {
                ...fiatRatesInitialState,
                current: {
                    [getFiatRateKey(eth, 'usd')]: rate(eth, 1000),
                    [getFiatRateKey(pol, 'usd')]: rate(pol, 5),
                    [getFiatRateKey(eth, 'usd', contract)]: rate(eth, 1),
                    [getFiatRateKey(pol, 'usd', contract)]: rate(pol, 1),
                },
            },
        },
        earn: { staking: mockStakingState() },
        tokenDefinitions: { [eth]: { coin }, [pol]: { coin: { ...coin, hide: [contract] } } },
    };

    return { state, ethereum, polygon, empty, contract, rate };
};

it('values the same EVM address from either network, including only its visible tokens', () => {
    const { state, ethereum, polygon } = setup();

    for (const account of [ethereum, polygon]) {
        const { fiatValue, isApproximate, assetCount } = selectEvmAccountFiatBalance(
            state,
            account.key,
        );

        expect(assetCount).toBe(3);
        expect(fiatValue?.toFixed()).toBe('1013');
        expect(isApproximate).toBe(false);
    }
});

it('distinguishes an empty account from holdings without any known prices', () => {
    const { state, ethereum, polygon, empty, rate } = setup({ polygonBalance: '0' });
    state.wallet.fiat.current = {
        [getFiatRateKey(polygon.symbol, 'usd')]: rate(polygon.symbol, 5),
    };

    const unpriced = selectEvmAccountFiatBalance(state, ethereum.key);
    const noHoldings = selectEvmAccountFiatBalance(state, empty.key);

    expect(unpriced.assetCount).toBe(2);
    expect(unpriced.fiatValue).toBeNull();
    expect(noHoldings.assetCount).toBe(0);
    expect(noHoldings.fiatValue?.toFixed()).toBe('0');
});

it('keeps priced tokens in the partial total even when the network rates are missing', () => {
    const { state, ethereum, contract, rate } = setup();
    state.wallet.fiat.current = {
        [getFiatRateKey(ethereum.symbol, 'usd', contract)]: rate(ethereum.symbol, 1),
    };

    const { fiatValue, isApproximate } = selectEvmAccountFiatBalance(state, ethereum.key);

    expect(fiatValue?.toFixed()).toBe('3');
    expect(isApproximate).toBe(true);
});

it('marks the total as partial when a network could not load the address', () => {
    const { state, ethereum, polygon } = setup();
    const failed = mockWalletAccount(
        { symbol: polygon.symbol, descriptor: asAccountDescriptor('failed:0:pol:normal') },
        undefined,
        { failed: true, error: 'Offline' },
    );
    state.wallet.accounts = [ethereum, failed];

    const { fiatValue, isApproximate } = selectEvmAccountFiatBalance(state, ethereum.key);

    expect(selectEvmAccountFailedNetworks(state, ethereum.key)).toEqual([polygon.symbol]);
    expect(fiatValue?.toFixed()).toBe('1003');
    expect(isApproximate).toBe(true);
});
