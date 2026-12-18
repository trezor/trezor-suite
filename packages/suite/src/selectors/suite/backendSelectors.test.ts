import { type Blockchain } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { BLOCKCHAIN, type BlockchainCoin, type BlockchainError } from '@trezor/blockchain-core';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { createWalletReducer } from '#src/reducers/wallet/walletReducer';

import {
    selectConnectingBackends,
    selectCustomBackendsStatus,
    selectHasConnectedNetworkBackend,
    selectIsAccountCustomBackendUnreachable,
    selectIsCustomBackendUnreachable,
    selectUnreachableCustomBackendSymbol,
} from './backendSelectors';
import { mockExtraDependenciesForReducers } from '../../../mocks/mockExtraDependenciesForReducers';

const walletReducers = createWalletReducer(mockExtraDependenciesForReducers);

type State = { wallet: ReturnType<typeof walletReducers> };

const btc = asNetworkSymbol('btc');
const ltc = asNetworkSymbol('ltc');
const eth = asNetworkSymbol('eth');
const customUrl = 'unreachable.example:50001:t';
const customBackend: Blockchain['backends'] = {
    selected: 'electrum',
    urls: { electrum: [customUrl] },
};

// btc on a custom backend and ltc on the default one both have accounts, eth is enabled without accounts
const createState = (): State => {
    const wallet = walletReducers(undefined, { type: 'test-init' });

    return {
        wallet: {
            ...wallet,
            accounts: [mockWalletAccount({ symbol: btc }), mockWalletAccount({ symbol: ltc })],
            settings: { ...wallet.settings, enabledNetworks: [btc, ltc, eth] },
            blockchain: {
                ...wallet.blockchain,
                [btc]: { ...wallet.blockchain[btc]!, backends: customBackend },
            },
        },
    };
};

const withBlockchain = (
    state: State,
    symbol: 'btc' | 'ltc' | 'eth',
    blockchain: Partial<Blockchain>,
): State => {
    const networkSymbol = asNetworkSymbol(symbol);

    return {
        wallet: {
            ...state.wallet,
            blockchain: {
                ...state.wallet.blockchain,
                [networkSymbol]: { ...state.wallet.blockchain[networkSymbol]!, ...blockchain },
            },
        },
    };
};

const reportBlockchainError = (
    state: State,
    shortcut: string,
    payload: Omit<BlockchainError, 'coin'>,
): State => ({
    wallet: walletReducers(state.wallet, {
        type: BLOCKCHAIN.ERROR,
        payload: { coin: { shortcut } as BlockchainCoin, ...payload },
    }),
});

const reportReplacedBackend = (state: State, shortcut: string, identity?: string) =>
    reportBlockchainError(state, shortcut, {
        identity,
        error: 'Backend disconnected',
        code: 'Backend_Disconnected',
    });

describe('selectConnectingBackends', () => {
    it('lists networks with accounts that are neither connected nor failed, with their custom URLs', () => {
        expect(selectConnectingBackends(createState())).toEqual([
            { symbol: btc, customUrls: [customUrl], isCustom: true, status: 'connecting' },
            { symbol: ltc, customUrls: [], isCustom: false, status: 'connecting' },
        ]);
    });

    it('leaves out connected and failed networks', () => {
        const state = withBlockchain(
            withBlockchain(createState(), 'btc', { connected: true }),
            'ltc',
            { error: 'connect failed' },
        );

        expect(selectConnectingBackends(state)).toEqual([]);
    });
});

describe('selectIsCustomBackendUnreachable', () => {
    it('is true for a custom backend that failed to connect', () => {
        expect(
            selectIsCustomBackendUnreachable(
                withBlockchain(createState(), 'btc', { error: 'connect failed' }),
                btc,
            ),
        ).toBe(true);
    });

    it('is false while the custom backend is still connecting', () => {
        expect(selectIsCustomBackendUnreachable(createState(), btc)).toBe(false);
    });

    it('is false for a network on the default backend', () => {
        expect(selectIsCustomBackendUnreachable(createState(), ltc)).toBe(false);
    });

    it('is false while a replaced custom backend waits for its successor to connect', () => {
        const state = reportReplacedBackend(createState(), 'BTC');

        expect(selectIsCustomBackendUnreachable(state, btc)).toBe(false);
    });

    it('is true once the successor of a replaced custom backend fails to connect', () => {
        const state = reportBlockchainError(reportReplacedBackend(createState(), 'BTC'), 'BTC', {
            error: 'connect failed',
        });

        expect(selectIsCustomBackendUnreachable(state, btc)).toBe(true);
    });

    it('is false once the custom backend is connected', () => {
        expect(
            selectIsCustomBackendUnreachable(
                withBlockchain(createState(), 'btc', { connected: true }),
                btc,
            ),
        ).toBe(false);
    });

    it('is false for a network without accounts, whose idle connection was closed', () => {
        const state = withBlockchain(createState(), 'eth', {
            backends: { selected: 'blockbook', urls: { blockbook: ['https://eth.example'] } },
            error: 'Backend disconnected',
        });

        expect(selectIsCustomBackendUnreachable(state, eth)).toBe(false);
    });

    it('is false for a network whose only account does not sync through Trezor Connect', () => {
        const state = withBlockchain(createState(), 'btc', { error: 'connect failed' });
        const coinjoinOnlyState = {
            wallet: {
                ...state.wallet,
                accounts: [
                    {
                        ...mockWalletAccount({ symbol: btc }),
                        backendType: 'coinjoin' as const,
                        status: 'ready' as const,
                    },
                ],
            },
        };

        expect(selectIsCustomBackendUnreachable(coinjoinOnlyState, btc)).toBe(false);
    });
});

describe('selectCustomBackendsStatus', () => {
    it('is connecting while the custom backend has neither connected nor failed', () => {
        expect(selectCustomBackendsStatus(createState())).toBe('connecting');
    });

    it('is connected once the custom backend connects', () => {
        expect(
            selectCustomBackendsStatus(withBlockchain(createState(), 'btc', { connected: true })),
        ).toBe('connected');
    });

    it('is failed when the custom backend failed to connect', () => {
        expect(
            selectCustomBackendsStatus(
                withBlockchain(createState(), 'btc', { error: 'connect failed' }),
            ),
        ).toBe('failed');
    });

    it('ignores default backends', () => {
        const state = withBlockchain(
            withBlockchain(createState(), 'btc', { connected: true }),
            'ltc',
            { error: 'connect failed' },
        );

        expect(selectCustomBackendsStatus(state)).toBe('connected');
    });
});

describe('selectHasConnectedNetworkBackend', () => {
    it('is false while no network with accounts is connected', () => {
        expect(
            selectHasConnectedNetworkBackend(
                withBlockchain(createState(), 'eth', { connected: true }),
            ),
        ).toBe(false);
    });

    it('is true once one network with accounts connects', () => {
        expect(
            selectHasConnectedNetworkBackend(
                withBlockchain(createState(), 'ltc', { connected: true }),
            ),
        ).toBe(true);
    });
});

describe('selectUnreachableCustomBackendSymbol', () => {
    it('returns the custom backend network that failed to connect', () => {
        expect(
            selectUnreachableCustomBackendSymbol(
                withBlockchain(createState(), 'btc', { error: 'connect failed' }),
            ),
        ).toBe(btc);
    });

    it('returns nothing while the custom backend is still connecting', () => {
        expect(selectUnreachableCustomBackendSymbol(createState())).toBeUndefined();
    });

    it('returns nothing when more than one custom backend failed to connect', () => {
        const state = withBlockchain(
            withBlockchain(createState(), 'btc', { error: 'connect failed' }),
            'ltc',
            { backends: customBackend, error: 'connect failed' },
        );

        expect(selectUnreachableCustomBackendSymbol(state)).toBeUndefined();
    });
});

describe('selectIsAccountCustomBackendUnreachable', () => {
    const btcAccount = mockWalletAccount({ symbol: btc });
    const ltcAccount = mockWalletAccount({ symbol: ltc });
    const ethAccount = mockWalletAccount({ symbol: eth });
    const ethCustomBackend: Blockchain['backends'] = {
        selected: 'blockbook',
        urls: { blockbook: ['https://eth.example'] },
    };

    it('is true for an account whose custom backend failed to connect', () => {
        expect(
            selectIsAccountCustomBackendUnreachable(
                withBlockchain(createState(), 'btc', { error: 'connect failed' }),
                btcAccount,
            ),
        ).toBe(true);
    });

    it('is false while the custom backend is still connecting', () => {
        expect(selectIsAccountCustomBackendUnreachable(createState(), btcAccount)).toBe(false);
    });

    it('is false for an account on a failed default backend', () => {
        expect(
            selectIsAccountCustomBackendUnreachable(
                withBlockchain(createState(), 'ltc', { error: 'connect failed' }),
                ltcAccount,
            ),
        ).toBe(false);
    });

    it('is false for an account that does not sync through Trezor Connect', () => {
        expect(
            selectIsAccountCustomBackendUnreachable(
                withBlockchain(createState(), 'btc', { error: 'connect failed' }),
                { ...btcAccount, backendType: 'coinjoin' },
            ),
        ).toBe(false);
    });

    it('follows the connection of the account identity rather than the network', () => {
        const state = withBlockchain(createState(), 'eth', {
            backends: ethCustomBackend,
            connected: true,
            identityConnections: {
                [ethAccount.deviceState]: { connected: false, error: 'connect failed' },
            },
        });

        expect(selectIsAccountCustomBackendUnreachable(state, ethAccount)).toBe(true);
    });

    it('is false while the replaced backend of the account identity waits for its successor', () => {
        const state = reportReplacedBackend(
            withBlockchain(createState(), 'eth', { backends: ethCustomBackend, connected: true }),
            'ETH',
            ethAccount.deviceState,
        );

        expect(selectIsAccountCustomBackendUnreachable(state, ethAccount)).toBe(false);
    });

    it('is false when the account identity is connected while the network is not', () => {
        const state = withBlockchain(createState(), 'eth', {
            backends: ethCustomBackend,
            error: 'connect failed',
            identityConnections: { [ethAccount.deviceState]: { connected: true } },
        });

        expect(selectIsAccountCustomBackendUnreachable(state, ethAccount)).toBe(false);
    });
});
