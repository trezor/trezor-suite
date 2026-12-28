import { type ExchangeIssue } from './getExchangeIssue';
import { getTradingExchangeIssue } from './getTradingExchangeIssue';

const HIGH_RISK_ISSUE: ExchangeIssue = {
    type: 'high-risk',
    severity: 'critical',
    validation: { riskLevel: 'Malicious', features: [] },
};

const PRICE_IMPACT_ISSUE: ExchangeIssue = {
    type: 'price-impact',
    severity: 'warning',
    deviation: 0.12,
};

describe('getTradingExchangeIssue', () => {
    it('flattens a price impact issue with its severity', () => {
        expect(getTradingExchangeIssue(PRICE_IMPACT_ISSUE)).toBe('price-impact-warning');
        expect(getTradingExchangeIssue({ ...PRICE_IMPACT_ISSUE, severity: 'critical' })).toBe(
            'price-impact-critical',
        );
    });

    it('keeps the other issue types as they are', () => {
        expect(getTradingExchangeIssue(HIGH_RISK_ISSUE)).toBe('high-risk');
        expect(
            getTradingExchangeIssue({
                type: 'high-risk-with-price-impact',
                severity: 'critical',
                validation: { riskLevel: 'Malicious', features: [] },
                deviation: 0.99,
            }),
        ).toBe('high-risk-with-price-impact');
        expect(getTradingExchangeIssue({ type: 'slippage-too-low', severity: 'warning' })).toBe(
            'slippage-too-low',
        );
    });
});
