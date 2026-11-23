import { getYieldClaimFeedbackContext } from './earnFeedback';

describe(getYieldClaimFeedbackContext.name, () => {
    it('identifies rewards by network and distinct token symbols', () => {
        expect(
            getYieldClaimFeedbackContext([
                { token: { symbol: 'USDC', networkSymbol: 'base' } },
                { token: { symbol: 'MORPHO', networkSymbol: 'base' } },
                { token: { symbol: 'USDC', networkSymbol: 'base' } },
            ]),
        ).toEqual({ feature: 'yield', networkSymbol: 'base', tokenSymbols: ['MORPHO', 'USDC'] });
    });

    it('keeps the account network when reward metadata is unavailable', () => {
        expect(getYieldClaimFeedbackContext([], 'eth')).toEqual({
            feature: 'yield',
            networkSymbol: 'eth',
        });
    });
});
