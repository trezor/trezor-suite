import { mockAccountUtxo } from '@suite-common/key-exposure/mocks';

import { getExposedCoinsSendDraft } from './getExposedCoinsSendDraft';

describe(getExposedCoinsSendDraft.name, () => {
    const utxos = [
        mockAccountUtxo({ address: 'bc1qexposed', path: "m/84'/0'/0'/0/0", amount: '1000' }),
        mockAccountUtxo({
            address: 'bc1qexposed',
            path: "m/84'/0'/0'/0/0",
            amount: '2000',
            vout: 1,
        }),
    ];

    it('opens coin control with exactly the given coins selected', () => {
        const draft = getExposedCoinsSendDraft({
            utxos,
            baseCurrency: 'usd',
            networkType: 'bitcoin',
        });

        expect(draft.isCoinControlEnabled).toBe(true);
        expect(draft.options).toContain('utxoSelection');
        expect(draft.selectedUtxos).toEqual(utxos);
    });

    it('keeps the default options and leaves the recipient empty', () => {
        const draft = getExposedCoinsSendDraft({
            utxos,
            baseCurrency: 'usd',
            networkType: 'bitcoin',
        });

        expect(draft.options).toContain('broadcast');
        expect(draft.outputs).toHaveLength(1);
        expect(draft.outputs[0]).toMatchObject({
            address: '',
            amount: '',
            currency: { value: 'usd' },
        });
    });
});
