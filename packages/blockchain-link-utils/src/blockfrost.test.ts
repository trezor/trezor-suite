import fixtures from './__fixtures__/blockfrost';
import {
    createTransactionTransformer,
    filterTokenTransfers,
    parseAsset,
    transformAccountInfo,
    transformInputOutput,
    transformProtocolParameters,
    transformTokenInfo,
    transformTransaction,
    transformUtxos,
} from './blockfrost';

describe('blockfrost/utils', () => {
    describe('transformUtxos', () => {
        fixtures.transformUtxos.forEach(f => {
            it(f.description, () => {
                // @ts-expect-error incorrect params
                expect(transformUtxos(f.utxos)).toEqual(f.result);
            });
        });
    });

    describe('parseAsset', () => {
        fixtures.parseAsset.forEach(f => {
            it(f.description, () => {
                expect(parseAsset(f.hex)).toEqual(f.result);
            });
        });
    });

    describe('transformTokenInfo', () => {
        fixtures.transformTokenInfo.forEach(f => {
            it(f.description, () => {
                expect(transformTokenInfo(f.tokens)).toEqual(f.result);
            });
        });
    });

    describe('transformInputOutput', () => {
        fixtures.transformInputOutput.forEach(f => {
            it(f.description, () => {
                // @ts-expect-error incorrect params
                expect(transformInputOutput(f.data, f.asset)).toEqual(f.result);
            });
        });
    });

    describe('transformTransaction', () => {
        fixtures.transformTransaction.forEach(f => {
            it(f.description, () => {
                expect(
                    // @ts-expect-error incorrect params
                    transformTransaction(f.data, f.accountAddress ?? f.descriptor),
                ).toMatchObject(f.result);
            });
        });
    });

    describe('filterTokenTransfers in a transaction the account pays for', () => {
        const coin = `${'a'.repeat(56)}01`;
        const nft = `${'b'.repeat(56)}02`;
        const poolNft = `${'c'.repeat(56)}03`;
        const accountAddress = {
            change: [{ address: 'myChange', path: 'm/1/0', transfers: 1 }],
            used: [{ address: 'myUsed', path: 'm/0/0', transfers: 1 }],
            unused: [],
        };
        const utxo = (address: string, tokens: Record<string, string> = {}) => ({
            address,
            output_index: 0,
            amount: [
                { unit: 'lovelace', quantity: '2000000' },
                ...Object.entries(tokens).map(([unit, quantity]) => ({
                    unit,
                    quantity,
                    decimals: 0,
                    fingerprint: `asset1${unit}`,
                })),
            ],
        });

        it.each([
            {
                description: 'skips own tokens returned to a used address',
                inputs: [utxo('myUsed', { [coin]: '100' })],
                outputs: [utxo('shop'), utxo('myUsed', { [coin]: '100' })],
                result: [],
            },
            {
                description: 'shows a bought token as received, also on a change address',
                inputs: [utxo('myUsed'), utxo('shop', { [nft]: '1' })],
                outputs: [utxo('shop'), utxo('myChange', { [nft]: '1' })],
                result: [
                    { type: 'recv', contract: nft, amount: '1', from: 'shop', to: 'myChange' },
                ],
            },
            {
                description: 'skips what a pool keeps and adds up what the account got from it',
                inputs: [utxo('myUsed'), utxo('pool', { [coin]: '1000', [poolNft]: '1' })],
                outputs: [
                    utxo('pool', { [coin]: '990', [poolNft]: '1' }),
                    utxo('myUsed', { [coin]: '4' }),
                    utxo('myChange', { [coin]: '6' }),
                ],
                result: [
                    { type: 'recv', contract: coin, amount: '10', from: 'pool', to: 'myUsed' },
                ],
            },
            {
                description: 'shows only the sold amount when the pool already holds the token',
                inputs: [utxo('myUsed', { [coin]: '100' }), utxo('pool', { [coin]: '1000' })],
                outputs: [utxo('pool', { [coin]: '1030' }), utxo('myUsed', { [coin]: '70' })],
                result: [
                    { type: 'sent', contract: coin, amount: '30', from: 'myUsed', to: 'pool' },
                ],
            },
            {
                description: 'shows only the part of an own token that leaves as sent',
                inputs: [utxo('myUsed', { [coin]: '100' })],
                outputs: [utxo('friend', { [coin]: '30' }), utxo('myUsed', { [coin]: '70' })],
                result: [
                    { type: 'sent', contract: coin, amount: '30', from: 'myUsed', to: 'friend' },
                ],
            },
        ])('$description', ({ inputs, outputs, result }) => {
            const transaction = { address: 'myUsed', txUtxos: { inputs, outputs } };

            // @ts-expect-error incomplete transaction
            const transfers = filterTokenTransfers(accountAddress, transaction, 'sent');

            expect(
                transfers.map(({ type, contract, amount, from, to }) => ({
                    type,
                    contract,
                    amount,
                    from,
                    to,
                })),
            ).toEqual(result);
        });
    });

    describe('createTransactionTransformer', () => {
        fixtures.transformTransaction.forEach(f => {
            it(f.description, () => {
                expect(
                    // @ts-expect-error incorrect params
                    createTransactionTransformer(f.accountAddress ?? f.descriptor)(f.data),
                ).toMatchObject(f.result);
            });
        });
    });

    describe('transformAccountInfo', () => {
        fixtures.transformAccountInfo.forEach(f => {
            it(f.description, () => {
                // @ts-expect-error incorrect params
                expect(transformAccountInfo(f.data)).toEqual(f.result);
            });
        });
    });

    describe('transformProtocolParameters', () => {
        const epochParameters = {
            epoch: 656,
            min_fee_a: 44,
            min_fee_b: 155381,
            max_tx_size: 16384,
            max_val_size: '5000',
            key_deposit: '2000000',
            pool_deposit: '500000000',
            coins_per_utxo_size: '4310',
        };

        it('maps Blockfrost epoch parameters', () => {
            expect(transformProtocolParameters(epochParameters)).toEqual({
                epoch: 656,
                minFeeA: '44',
                minFeeB: '155381',
                maxTxSize: 16384,
                maxValueSize: 5000,
                keyDeposit: '2000000',
                poolDeposit: '500000000',
                coinsPerUtxoByte: '4310',
            });
        });

        it('keeps nullable fields as null', () => {
            expect(
                transformProtocolParameters({
                    ...epochParameters,
                    max_val_size: null,
                    coins_per_utxo_size: null,
                }),
            ).toMatchObject({ maxValueSize: null, coinsPerUtxoByte: null });
        });
    });
});
