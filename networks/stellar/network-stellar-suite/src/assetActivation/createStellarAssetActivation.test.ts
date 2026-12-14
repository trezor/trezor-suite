import {
    addStellarContractTokenThunk,
    removeStellarContractTokenThunk,
} from '@suite-common/wallet-core';
import type { Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { STELLAR_CONTRACT_TOKENS } from '@trezor/network-stellar/constants';

import { createStellarAssetActivation } from './createStellarAssetActivation';
import { createStellarAssetActivationStore } from './createStellarAssetActivationStore';

jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    addStellarContractTokenThunk: jest.fn(payload => ({ type: 'add', payload })),
    removeStellarContractTokenThunk: jest.fn(payload => ({ type: 'remove', payload })),
}));

const ISSUER = 'GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN';
const CLASSIC_TOKEN = `USDC-${ISSUER}`;
const OTHER_CLASSIC_TOKEN = `EURC-${ISSUER}`;
const CONTRACT_TOKEN = 'CCW67TSZV3SSS2HXMBQ5JFGCKJNXKZM7UQUWUZPUTHXSTZLEO7SJMI75';
const CURATED_CONTRACT_TOKEN = STELLAR_CONTRACT_TOKENS[0]!.contract;

const classicToken = { standard: 'STELLAR-CLASSIC', contract: CLASSIC_TOKEN, decimals: 7 } as const;
const contractToken = {
    standard: 'STELLAR-CONTRACT',
    contract: CONTRACT_TOKEN,
    decimals: 7,
} as const;

const createAccount = (symbol: 'xlm' | 'eth', tokens: Account['tokens'] = []) =>
    mockWalletAccount({ symbol: asNetworkSymbol(symbol), tokens });

const ACCOUNT_KEY = createAccount('xlm').key;

const setup = (watchedContracts: string[] = []) => {
    const store = createStellarAssetActivationStore();
    store.subscribe(jest.fn());
    const dispatch = jest.fn();
    const getState = () => ({
        wallet: { stellarContractTokens: { [ACCOUNT_KEY]: watchedContracts } },
    });

    return {
        store,
        dispatch,
        assetActivation: createStellarAssetActivation({ store, dispatch, getState }),
    };
};

describe('createStellarAssetActivation', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it.each([
        ['active', 'xlm', CLASSIC_TOKEN, [classicToken], []],
        ['inactive', 'xlm', OTHER_CLASSIC_TOKEN, [classicToken], []],
        ['inactive', 'xlm', CLASSIC_TOKEN, undefined, []],
        ['inactive', 'xlm', CLASSIC_TOKEN, [], []],
        ['active', 'xlm', CONTRACT_TOKEN, [], [CONTRACT_TOKEN]],
        ['inactive', 'xlm', CONTRACT_TOKEN, [], []],
        ['active', 'xlm', CURATED_CONTRACT_TOKEN, [], [CURATED_CONTRACT_TOKEN]],
        ['inactive', 'xlm', CURATED_CONTRACT_TOKEN, [], []],
        ['not-applicable', 'xlm', CONTRACT_TOKEN, [contractToken], []],
        ['active', 'xlm', CONTRACT_TOKEN, [contractToken], [CONTRACT_TOKEN]],
        ['not-applicable', 'eth', CLASSIC_TOKEN, [classicToken], []],
    ] as const)(
        'getStatus returns %s on %s for %s',
        (expected, symbol, contractAddress, tokens, watchedContracts) => {
            const { assetActivation } = setup([...watchedContracts]);
            const account = createAccount(symbol, tokens && [...tokens]);

            expect(assetActivation.getStatus({ account, contractAddress })).toBe(expected);
        },
    );

    it.each(['activate', 'deactivate'] as const)(
        '%s of a classic asset hands the request to the host and resolves with its result',
        async mode => {
            const { store, assetActivation } = setup();
            const account = createAccount('xlm');

            const pending = assetActivation[mode]({ account, contractAddress: CLASSIC_TOKEN });

            expect(store.getRequest()).toEqual({ account, contractAddress: CLASSIC_TOKEN, mode });
            store.finish('completed');
            await expect(pending).resolves.toBe('completed');
        },
    );

    it.each([
        ['activate', addStellarContractTokenThunk, []],
        ['deactivate', removeStellarContractTokenThunk, [CONTRACT_TOKEN]],
    ] as const)(
        '%s of a contract token updates the watch list without opening the host',
        async (mode, thunk, watchedContracts) => {
            const { store, dispatch, assetActivation } = setup([...watchedContracts]);

            await expect(
                assetActivation[mode]({
                    account: createAccount('xlm'),
                    contractAddress: CONTRACT_TOKEN,
                }),
            ).resolves.toBe('completed');

            expect(thunk).toHaveBeenCalledWith({
                accountKey: ACCOUNT_KEY,
                contract: CONTRACT_TOKEN,
            });
            expect(dispatch).toHaveBeenCalledTimes(1);
            expect(store.getRequest()).toBeNull();
        },
    );

    it.each(['activate', 'deactivate'] as const)(
        '%s cancels without opening the host when the asset is not applicable',
        async mode => {
            const { store, dispatch, assetActivation } = setup();

            await expect(
                assetActivation[mode]({
                    account: createAccount('eth'),
                    contractAddress: CLASSIC_TOKEN,
                }),
            ).resolves.toBe('cancelled');
            await expect(
                assetActivation[mode]({
                    account: createAccount('xlm', [contractToken]),
                    contractAddress: CONTRACT_TOKEN,
                }),
            ).resolves.toBe('cancelled');
            expect(store.getRequest()).toBeNull();
            expect(dispatch).not.toHaveBeenCalled();
        },
    );

    it('activateManually opens the token input in the host', async () => {
        const { store, assetActivation } = setup();
        const account = createAccount('xlm');

        const pending = assetActivation.activateManually({ account });

        expect(store.getRequest()).toEqual({ account, mode: 'input' });
        store.finish('cancelled');
        await expect(pending).resolves.toBe('cancelled');
    });

    it('activateManually cancels on another network', async () => {
        const { store, assetActivation } = setup();

        await expect(
            assetActivation.activateManually({ account: createAccount('eth') }),
        ).resolves.toBe('cancelled');
        expect(store.getRequest()).toBeNull();
    });
});
