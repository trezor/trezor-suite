import type { Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { createStellarAssetActivation } from './createStellarAssetActivation';
import { createStellarAssetActivationStore } from './createStellarAssetActivationStore';

const ISSUER = 'GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN';
const CLASSIC_TOKEN = `USDC-${ISSUER}`;
const OTHER_CLASSIC_TOKEN = `EURC-${ISSUER}`;
const CONTRACT_TOKEN = 'CCW67TSZV3SSS2HXMBQ5JFGCKJNXKZM7UQUWUZPUTHXSTZLEO7SJMI75';

const classicToken = { standard: 'STELLAR-CLASSIC', contract: CLASSIC_TOKEN, decimals: 7 } as const;

const createAccount = (symbol: 'xlm' | 'eth', tokens: Account['tokens']) =>
    mockWalletAccount({ symbol: asNetworkSymbol(symbol), tokens });

const setup = () => {
    const store = createStellarAssetActivationStore();
    store.subscribe(jest.fn());

    return { store, assetActivation: createStellarAssetActivation({ store }) };
};

describe('createStellarAssetActivation', () => {
    it.each([
        ['active', 'xlm', CLASSIC_TOKEN, [classicToken]],
        ['inactive', 'xlm', OTHER_CLASSIC_TOKEN, [classicToken]],
        ['inactive', 'xlm', CLASSIC_TOKEN, undefined],
        ['inactive', 'xlm', CLASSIC_TOKEN, []],
        ['not-applicable', 'xlm', CONTRACT_TOKEN, []],
        ['not-applicable', 'xlm', '', []],
        ['not-applicable', 'eth', CLASSIC_TOKEN, [classicToken]],
    ] as const)(
        'getStatus returns %s on %s for %s',
        (expected, symbol, contractAddress, tokens) => {
            const { assetActivation } = setup();
            const account = createAccount(symbol, tokens && [...tokens]);

            expect(assetActivation.getStatus({ account, contractAddress })).toBe(expected);
        },
    );

    it.each(['activate', 'deactivate'] as const)(
        '%s hands the request to the host and resolves with its result',
        async mode => {
            const { store, assetActivation } = setup();
            const account = createAccount('xlm', []);

            const pending = assetActivation[mode]({ account, contractAddress: CLASSIC_TOKEN });

            expect(store.getRequest()).toEqual({ account, contractAddress: CLASSIC_TOKEN, mode });
            store.finish('completed');
            await expect(pending).resolves.toBe('completed');
        },
    );

    it.each(['activate', 'deactivate'] as const)(
        '%s cancels without opening the host when the asset is not applicable',
        async mode => {
            const { store, assetActivation } = setup();

            await expect(
                assetActivation[mode]({
                    account: createAccount('eth', []),
                    contractAddress: CLASSIC_TOKEN,
                }),
            ).resolves.toBe('cancelled');
            await expect(
                assetActivation[mode]({
                    account: createAccount('xlm', []),
                    contractAddress: CONTRACT_TOKEN,
                }),
            ).resolves.toBe('cancelled');
            expect(store.getRequest()).toBeNull();
        },
    );
});
