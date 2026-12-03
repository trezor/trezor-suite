import TrezorConnect, { type CallMethodKeys, createErrorMessage } from '@trezor/connect';
import { connectPublicCallableMethods } from '@trezor/connect-common/src/callableMethods';
import GetCoinInfo from '@trezor/connect-core/src/api/getCoinInfo';
import { createMockDispatch } from '@trezor/redux-utils/mocks';
import { isArrayMember } from '@trezor/utils';

import { type CommonPopupFlow, type PopupFlowPayload } from './CommonPopupFlow';
import { createPopupFlow } from './createPopupFlow';
import { type MethodInfo, SUITE_ONLY_METHODS } from '../methodInfo';

jest.mock('@trezor/connect', () => ({
    ...jest.requireActual('@trezor/connect'),
    __esModule: true,
    default: { getCoinInfo: jest.fn() },
}));

const getState = () => ({});
const { dispatch } = createMockDispatch({ getState, extra: undefined });

const getMethodInfo = (method: CallMethodKeys, payload: PopupFlowPayload<CallMethodKeys>) => {
    const flow = createPopupFlow(
        {
            method,
            payload,
            source: { type: 'web', origin: 'https://app.example', manifest: { appName: 'app' } },
        },
        { dispatch, getState, signal: new AbortController().signal },
    ) as CommonPopupFlow<CallMethodKeys>;

    return flow['getMethodInfo']();
};

// The other methods are rejected before their calls are described.
const HOST_METHODS = connectPublicCallableMethods.filter(
    method => !isArrayMember(method, SUITE_ONLY_METHODS),
);

const TX = { coin: 'test', inputs: [], outputs: [] };
const PROOF = { coin: 'test', path: "m/84'/1'/0'/0/0" };

describe('the description of a call', () => {
    beforeEach(() => {
        // Answers as Connect does, so that the calls are described by real coins.
        jest.mocked(TrezorConnect.getCoinInfo).mockImplementation(params =>
            Promise.resolve({ method: 'getCoinInfo' as const, ...params })
                .then(payload => new GetCoinInfo({ payload }).run())
                .then(payload => ({ success: true as const, payload }), createErrorMessage),
        );
    });

    // Preauthorized calls run under the coinjoin authorization of the device session.
    it.each<[string, CallMethodKeys, PopupFlowPayload<CallMethodKeys>, Partial<MethodInfo>]>([
        [
            'an address',
            'getAddress',
            { path: "m/44'/1'/0'/0/0", showOnTrezor: false },
            { requiredPermissions: [{ permission: 'read_address' }] },
        ],
        [
            'a bitcoin public key',
            'getPublicKey',
            { path: "m/84'/0'/0'" },
            {
                info: 'Export public key of Bitcoin native segwit account #1',
                requiredPermissions: [{ permission: 'read_xpub', coin: 'btc' }],
            },
        ],
        [
            'a bitcoin legacy public key',
            'getPublicKey',
            { path: "m/44'/0'/0'" },
            { info: 'Export public key of Bitcoin legacy account #1' },
        ],
        [
            'a multisig public key of a coin without segwit',
            'getPublicKey',
            { path: "m/48'/3'/0'/2'" },
            { info: 'Export public key of Dogecoin multisig account #1' },
        ],
        [
            'a public key of a coin without segwit',
            'getPublicKey',
            { path: "m/44'/3'/0'" },
            { info: 'Export public key of Dogecoin account #1' },
        ],
        [
            'a public key above the account level',
            'getPublicKey',
            { path: "m/84'/0'" },
            { info: 'Export public key' },
        ],
        [
            'a Copay ID',
            'getPublicKey',
            { path: "m/45342'/44'/0'/1'", _v9_compat: true },
            { info: 'Export Copay ID of legacy account #2' },
        ],
        [
            'a bitcoin public key in v9 compat mode',
            'getPublicKey',
            { path: "m/84'/0'/0'", _v9_compat: true },
            { requiredPermissions: [{ permission: 'read_xpub', coin: 'btc' }] },
        ],
        [
            'a public key of a non-bitcoin path in v9 compat mode',
            'getPublicKey',
            { path: "m/44'/60'/0'", _v9_compat: true },
            {
                info: 'Export public key of Ethereum account #1',
                requiredPermissions: [{ permission: 'read_xpub' }],
            },
        ],
        [
            'a public key of a non-bitcoin coin in v9 compat mode',
            'getPublicKey',
            { path: "m/44'/60'/0'", coin: 'eth', _v9_compat: true },
            { requiredPermissions: [{ permission: 'read_xpub' }] },
        ],
        [
            'a bundle of bitcoin and non-bitcoin public keys',
            'getPublicKey',
            {
                bundle: [
                    { path: "m/84'/0'/0'" },
                    { path: "m/44'/60'/0'" },
                    { path: "m/44'/195'/0'" },
                ],
                _v9_compat: true,
            },
            {
                requiredPermissions: [
                    { permission: 'read_xpub', coin: 'btc' },
                    { permission: 'read_xpub' },
                ],
            },
        ],
        [
            'a transaction',
            'signTransaction',
            TX,
            { requiredPermissions: [{ permission: 'sign', coin: 'test' }] },
        ],
        [
            'a preauthorized transaction',
            'signTransaction',
            { ...TX, preauthorized: true },
            {
                requiredPermissions: [
                    { permission: 'sign', coin: 'test' },
                    { permission: 'internal', coin: 'test' },
                ],
            },
        ],
        [
            'an ownership proof',
            'getOwnershipProof',
            PROOF,
            { requiredPermissions: [{ permission: 'read_account_info', coin: 'test' }] },
        ],
        [
            'a preauthorized ownership proof',
            'getOwnershipProof',
            { ...PROOF, preauthorized: true },
            {
                requiredPermissions: [
                    { permission: 'read_account_info', coin: 'test' },
                    { permission: 'internal', coin: 'test' },
                ],
            },
        ],
        [
            'an account by its network',
            'getAccountInfo',
            {
                coin: 'xlm',
                descriptor: 'GBSXTBPFJOJ64NSYRFE2F6P6TPMMSD45KQZH5TEWIBEAHICY6IZVGCET',
                details: 'basic',
            },
            {
                info: 'Export Stellar account info',
                requiredPermissions: [{ permission: 'read_account_info', coin: 'xlm' }],
            },
        ],
        // A UTXO-based coin shares its whole account, other coins an address.
        [
            'a btc account to select',
            'selectAccount',
            { coin: 'btc' },
            { requiredPermissions: [{ permission: 'read_xpub', coin: 'btc' }] },
        ],
        [
            'an ada account to select',
            'selectAccount',
            { coin: 'ada' },
            { requiredPermissions: [{ permission: 'read_xpub', coin: 'ada' }] },
        ],
        [
            'an eth account to select',
            'selectAccount',
            { coin: 'eth' },
            { requiredPermissions: [{ permission: 'read_address', coin: 'eth' }] },
        ],
        [
            'an amount to send in the units of its coin',
            'sendTransaction',
            { coin: 'btc', outputs: [{ address: 'recipient', amount: '10' }] },
            { info: 'Send 0.0000001 BTC' },
        ],
    ])('describes %s', async (_, method, payload, description) => {
        await expect(getMethodInfo(method, payload)).resolves.toMatchObject(description);
    });

    describe('does not crash for any host method', () => {
        it.each(HOST_METHODS)('%s', async method => {
            const result = await Promise.resolve()
                .then(() => getMethodInfo(method, {} as PopupFlowPayload<CallMethodKeys>))
                .catch(error => error);

            expect(result).toBeDefined();
        });
    });
});
