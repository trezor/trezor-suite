import { mockStakingState } from '@suite-common/earn-staking/mocks';
import { type StakingPosition } from '@suite-common/earn-staking-common';
import { mockStakingPosition } from '@suite-common/earn-staking-common/mocks';
import { mockNetworksState } from '@suite-common/networks/mocks';
import { asDeviceKey } from '@suite-common/suite-types';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { type TokenDefinitionsState } from '@suite-common/token-definitions';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { mockAccountToken, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';

import { selectRoutedAssetTradeAccountKeys } from './selectRoutedAssetTradeAccountKeys';
import { type MockSuiteState } from '../../../../../../mocks/mockInitialAppState';

const DEVICE_KEY = asDeviceKey('device-key');

const ethSymbol = asNetworkSymbol('eth');
const btcSymbol = asNetworkSymbol('btc');
const deviceState = '1stTestnetAddress@device_id:0';
const usdcContract = `0x${'a'.repeat(40)}`;

const knownUsdc: TokenDefinitionsState = {
    [ethSymbol]: {
        coin: { error: false, isLoading: false, data: [usdcContract], hide: [], show: [] },
    },
};

type RoutedAssetParams = { symbol: NetworkSymbol; contractAddress?: string };

const buildState = (
    accounts: Account[],
    params: RoutedAssetParams | undefined,
    stakingPositions: Partial<Record<AccountKey, readonly StakingPosition[]>> = {},
): MockSuiteState =>
    ({
        earn: { staking: mockStakingState({ positions: stakingPositions }) },
        wallet: { accounts },
        device: {
            devices: [],
            buttonRequestsByPath: {},
            selectedDevice: mockSuiteDevice({
                key: DEVICE_KEY,
                state: { staticSessionId: deviceState },
            }),
        },
        networks: mockNetworksState([btcSymbol, ethSymbol]),
        debug: { showDebugMenu: false },
        tokenDefinitions: knownUsdc,
        router: { params },
    }) as unknown as MockSuiteState;

const account = (symbol: NetworkSymbol, index: number, overrides: Partial<Account> = {}) =>
    mockWalletAccount({
        symbol,
        index,
        descriptor: asAccountDescriptor(`${symbol}${index}`),
        balance: '0',
        formattedBalance: '0',
        ...overrides,
    });

describe('selectRoutedAssetTradeAccountKeys', () => {
    it('buys into the first receivable account and sells from the first account holding the token', () => {
        const withoutUsdc = account(ethSymbol, 0);
        const withUsdc = account(ethSymbol, 1, {
            tokens: [mockAccountToken({ contract: usdcContract, balance: '5' })],
        });
        const state = buildState([withoutUsdc, withUsdc], {
            symbol: ethSymbol,
            contractAddress: usdcContract,
        });

        expect(selectRoutedAssetTradeAccountKeys(state, DEVICE_KEY)).toEqual({
            buy: withoutUsdc.key,
            sell: withUsdc.key,
        });
    });

    it('sells from the first account with a coin balance and never from a coinjoin account', () => {
        const coinjoin = account(btcSymbol, 0, {
            accountType: 'coinjoin',
            balance: '1',
            formattedBalance: '1',
        });
        const empty = account(btcSymbol, 1);
        const funded = account(btcSymbol, 2, { balance: '2', formattedBalance: '2' });
        const state = buildState([coinjoin, empty, funded], { symbol: btcSymbol });

        expect(selectRoutedAssetTradeAccountKeys(state, DEVICE_KEY)).toEqual({
            buy: empty.key,
            sell: funded.key,
        });
    });

    it('offers no sell account when nothing holds the asset', () => {
        const empty = account(ethSymbol, 0);
        const state = buildState([empty], { symbol: ethSymbol });

        expect(selectRoutedAssetTradeAccountKeys(state, DEVICE_KEY)).toEqual({
            buy: empty.key,
            sell: undefined,
        });
    });

    it('buys a token the wallet holds none of, and sells it from no account', () => {
        const emptied = account(ethSymbol, 0, {
            tokens: [mockAccountToken({ contract: usdcContract, balance: '0' })],
        });
        const state = buildState([emptied], {
            symbol: ethSymbol,
            contractAddress: usdcContract,
        });

        expect(selectRoutedAssetTradeAccountKeys(state, DEVICE_KEY)).toEqual({
            buy: emptied.key,
            sell: undefined,
        });
    });

    it('sells from no account whose only funds are staked', () => {
        const stakedOnly = account(ethSymbol, 0);
        const state = buildState(
            [stakedOnly],
            { symbol: ethSymbol },
            {
                [stakedOnly.key]: [mockStakingPosition()],
            },
        );

        expect(selectRoutedAssetTradeAccountKeys(state, DEVICE_KEY)).toEqual({
            buy: stakedOnly.key,
            sell: undefined,
        });
    });

    it('offers nothing when the route has no asset', () => {
        const state = buildState([account(ethSymbol, 0, { balance: '1' })], undefined);

        expect(selectRoutedAssetTradeAccountKeys(state, DEVICE_KEY)).toEqual({
            buy: undefined,
            sell: undefined,
        });
    });
});
