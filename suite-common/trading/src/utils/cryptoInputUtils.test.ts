import { convertCryptoInputUnit, cryptoInputToUnits, unitsToCryptoInput } from './cryptoInputUtils';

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
