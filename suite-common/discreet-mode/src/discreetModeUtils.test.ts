import {
    DISCREET_PLACEHOLDER,
    redactNumericalSubstring,
    splitNumericalSubstrings,
} from './discreetModeUtils';

describe('redactNumericalSubstring', () => {
    it.each([
        ['1 234 567,89 Kč', '### Kč'],
        ['1\u00a0234\u00a0567,89 Kč', '### Kč'],
        ['1\u202f234\u202f567,89 €', '### €'],
        ["CHF 1'234'567.00", 'CHF ###'],
        ['CHF 1’234’567.00', 'CHF ###'],
        ['١٬٢٣٤٬٥٦٧٫٨٩', '###'],
        ['12,30 Kč', '### Kč'],
        ['-.,𝟙𝟚𝟛 BTC', '### BTC'],
        ['foo---bar,,,', 'foo---bar,,,'],
    ])('redacts the complete localized number in %s', (value, expected) => {
        expect(redactNumericalSubstring(value)).toBe(expected);
    });

    it('handles long punctuation runs without quadratic backtracking', () => {
        const punctuation = ','.repeat(100_000);

        expect(redactNumericalSubstring(punctuation)).toBe(punctuation);
        expect(redactNumericalSubstring(`${punctuation}١`)).toBe(DISCREET_PLACEHOLDER);
    });

    it('replaces sole number with placeholder', () => {
        expect(redactNumericalSubstring(123)).toBe(DISCREET_PLACEHOLDER);
        expect(redactNumericalSubstring('123')).toBe(DISCREET_PLACEHOLDER);
        expect(redactNumericalSubstring('0.001234')).toBe(DISCREET_PLACEHOLDER);
        expect(redactNumericalSubstring('-9,876,543.210001')).toBe(DISCREET_PLACEHOLDER);
        expect(redactNumericalSubstring('-.1')).toBe(DISCREET_PLACEHOLDER);
    });

    it('redacts only the number, not an accompanying symboll', () => {
        expect(redactNumericalSubstring('CZK 123')).toBe(`CZK ${DISCREET_PLACEHOLDER}`);
        expect(redactNumericalSubstring('0.001234 BTC')).toBe(`${DISCREET_PLACEHOLDER} BTC`);
        expect(redactNumericalSubstring('-9,876,543.210001€')).toBe(`${DISCREET_PLACEHOLDER}€`);
    });

    it('does not replace non-numerical strings', () => {
        expect(redactNumericalSubstring('foo')).toBe('foo');
        expect(redactNumericalSubstring('. , -.')).toBe('. , -.');
    });

    it('replaces multiple numerical substring', () => {
        expect(redactNumericalSubstring('Selling 0.001234 BTC yields 123 CZK')).toBe(
            `Selling ${DISCREET_PLACEHOLDER} BTC yields ${DISCREET_PLACEHOLDER} CZK`,
        );
    });
});

describe('splitNumericalSubstrings', () => {
    const text = (value: string) => ({ text: value, isNumerical: false });
    const number = (value: string) => ({ text: value, isNumerical: true });

    it.each([
        [
            '1 vote left. Vote to earn rewards.',
            [number('1'), text(' vote left. Vote to earn rewards.')],
        ],
        ['All 1,234 votes assigned', [text('All '), number('1,234'), text(' votes assigned')]],
        ['+6543 energy', [text('+'), number('6543'), text(' energy')]],
        ['-321 bandwidth', [number('-321'), text(' bandwidth')]],
        ['12 / 34', [number('12'), text(' / '), number('34')]],
        ['Energy', [text('Energy')]],
        ['', []],
    ])('splits %s', (value, expected) => {
        expect(splitNumericalSubstrings(value)).toEqual(expected);
    });

    it.each([
        '1 234 567,89 Kč',
        '-.,𝟙𝟚𝟛 BTC',
        'foo---bar,,,',
        'Selling 0.001234 BTC yields 123 CZK',
    ])('redacts %s the same way as redactNumericalSubstring', value => {
        const redacted = splitNumericalSubstrings(value)
            .map(part => (part.isNumerical ? DISCREET_PLACEHOLDER : part.text))
            .join('');

        expect(redacted).toBe(redactNumericalSubstring(value));
    });
});
