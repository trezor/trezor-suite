import type {
    PrecomposedTransactionFinal,
    SignTransactionAccount,
    SignTransactionDevice,
} from '@trezor/network-module-suite-common-types';
import stellar from '@trezor/network-stellar/runtime';

import {
    type StellarSignTransactionDeps,
    createStellarSignTransaction,
} from './signStellarTransaction';

const SENDER = 'GBBM6BKZPEHWYO3E3YKREDPQXMS4VK35YLNU7NFBRI26RAN7GI5POFBB';
const RECIPIENT = 'GB7KKHHVYLDIZEKYJPAJUOTBE5E3NJAXPSDZK7O6O44WR3EBRO5HRPVT';
const ISSUER = 'GD6WVYRVID442Y4JVWFWKWCZKB45UGHJAABBJRS22TUSTWGJYXIUR7N2';

const classicToken = {
    standard: 'STELLAR-CLASSIC',
    contract: `USDC-${ISSUER}`,
    decimals: 7,
} as const;
const contractToken = { standard: 'STELLAR-CONTRACT', contract: 'C', decimals: 7 } as const;

const existing = { success: true, payload: { empty: false } };
const notFound = { success: true, payload: { empty: true } };
const lookupFailed = { success: false, error: { message: 'Network Error' } };

type SignParams = {
    lookup: unknown;
    token?: PrecomposedTransactionFinal['token'];
    memo?: string;
};

const sign = async ({ lookup, token, memo }: SignParams) => {
    const stellarSignTransaction = jest.fn((_params: { xdrBase64: string }) =>
        Promise.resolve({ success: false, error: { code: 'Failure_ActionCancelled' } }),
    );
    const deps = {
        getTrezorBlockchain: () => ({ getAccountInfo: () => Promise.resolve(lookup) }),
        getTrezorConnect: () => ({ stellarSignTransaction }),
        getBlockchainUrl: () => 'https://stellar.example',
    } as unknown as StellarSignTransactionDeps;

    const result = await createStellarSignTransaction(deps)('xlm', {
        formState: { outputs: [{ address: RECIPIENT, amount: '100' }], destinationTag: memo },
        precomposedTransaction: {
            type: 'final',
            token,
            feePerByte: '100',
            outputs: [{ address: RECIPIENT, amount: '1000000000' }],
        } as PrecomposedTransactionFinal,
        selectedAccount: {
            symbol: 'xlm',
            descriptor: SENDER,
            path: "m/44'/148'/0'",
            misc: { stellarSequence: '1' },
        } as SignTransactionAccount,
        device: {} as SignTransactionDevice,
    });

    const xdr = stellarSignTransaction.mock.calls[0]?.[0].xdrBase64;
    const { parseTransactionFromXDR } = await stellar();

    return { result, transaction: xdr && parseTransactionFromXDR(xdr, false) };
};

describe(createStellarSignTransaction.name, () => {
    it.each([
        ['XLM when the recipient lookup fails', { lookup: lookupFailed }, 'could not be checked'],
        [
            'a token when the recipient lookup fails',
            { lookup: lookupFailed, token: classicToken },
            'could not be checked',
        ],
        [
            'a token for an account that is not created',
            { lookup: notFound, token: classicToken },
            'does not exist',
        ],
        [
            'a contract token with a memo',
            { lookup: existing, token: contractToken, memo: '123' },
            'with a memo',
        ],
    ])('refuses %s', async (_name, params, message) => {
        const { result, transaction } = await sign(params);

        expect(result).toEqual({
            success: false,
            error: { error: 'sign-transaction-failed', message: expect.stringContaining(message) },
        });
        expect(transaction).toBeUndefined();
    });

    it.each([
        ['an XLM payment', { lookup: existing }, 'payment'],
        ['an XLM payment with a memo', { lookup: existing, memo: '123' }, 'payment'],
        ['a token payment', { lookup: existing, token: classicToken, memo: '123' }, 'payment'],
        ['a new account', { lookup: notFound }, 'createAccount'],
    ])('passes %s to the device', async (_name, params: SignParams, type) => {
        const { transaction } = await sign(params);

        expect(transaction).toMatchObject({
            operations: [{ type, destination: RECIPIENT }],
            memo: { type: params.memo ? 'text' : 'none' },
        });
    });
});
