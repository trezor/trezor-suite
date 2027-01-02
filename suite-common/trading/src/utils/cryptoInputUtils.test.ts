import {
    convertCryptoInputForAsset,
    convertCryptoInputUnit,
    cryptoInputToUnits,
    unitsToCryptoInput,
} from './cryptoInputUtils';

const BITCOIN_DECIMALS = 8;

describe(convertCryptoInputUnit.name, () => {
    it('converts to whole sats, dropping a fraction of a sat', () => {
        expect(
            convertCryptoInputUnit('0.010000009', {
                isAmountInSats: true,
                decimals: BITCOIN_DECIMALS,
            }),
        ).toBe('1000000');
    });

    it('converts sats back to main units', () => {
        expect(
            convertCryptoInputUnit('1000000', {
                isAmountInSats: false,
                decimals: BITCOIN_DECIMALS,
            }),
        ).toBe('0.01');
    });

    it('keeps an input that is not a number', () => {
        expect(
            convertCryptoInputUnit('', { isAmountInSats: true, decimals: BITCOIN_DECIMALS }),
        ).toBe('');
    });
});

describe(convertCryptoInputForAsset.name, () => {
    it.each([
        {
            name: 'cuts the input to the decimals of the new asset',
            value: '1.123456789',
            cryptoDecimals: 6,
            amountUnitChange: undefined,
            expected: '1.123456',
        },
        {
            name: 'converts the input to whole sats when the new asset is in sats',
            value: '0.001500009',
            cryptoDecimals: 0,
            amountUnitChange: { isAmountInSats: true, decimals: BITCOIN_DECIMALS },
            expected: '150000',
        },
        {
            name: 'converts an input in sats to main units when the new asset is not in sats',
            value: '150000000',
            cryptoDecimals: 18,
            amountUnitChange: { isAmountInSats: false, decimals: BITCOIN_DECIMALS },
            expected: '1.5',
        },
        {
            name: 'keeps an input that is not a number',
            value: '',
            cryptoDecimals: 6,
            amountUnitChange: undefined,
            expected: '',
        },
    ])('$name', ({ value, cryptoDecimals, amountUnitChange, expected }) => {
        expect(convertCryptoInputForAsset(value, { cryptoDecimals, amountUnitChange })).toBe(
            expected,
        );
    });
});

describe(cryptoInputToUnits.name, () => {
    it('converts an input in sats to main units', () => {
        expect(
            cryptoInputToUnits({
                value: '16220',
                isAmountInSats: true,
                decimals: BITCOIN_DECIMALS,
            }),
        ).toBe('0.0001622');
    });

    it('keeps the input when it is not in sats', () => {
        expect(
            cryptoInputToUnits({
                value: '0.0001622',
                isAmountInSats: false,
                decimals: BITCOIN_DECIMALS,
            }),
        ).toBe('0.0001622');
    });

    it('keeps an empty input in sats empty', () => {
        expect(
            cryptoInputToUnits({ value: '', isAmountInSats: true, decimals: BITCOIN_DECIMALS }),
        ).toBe('');
    });
});

describe(unitsToCryptoInput.name, () => {
    it('converts main units to an input in sats', () => {
        expect(
            unitsToCryptoInput({
                value: '0.0001622',
                isAmountInSats: true,
                decimals: BITCOIN_DECIMALS,
            }),
        ).toBe('16220');
    });

    it('keeps main units when the input is not in sats', () => {
        expect(
            unitsToCryptoInput({
                value: '0.0001622',
                isAmountInSats: false,
                decimals: BITCOIN_DECIMALS,
            }),
        ).toBe('0.0001622');
    });
});
