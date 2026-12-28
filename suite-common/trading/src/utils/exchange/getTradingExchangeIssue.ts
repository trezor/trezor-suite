import { exhaustive } from '@trezor/type-utils';

import { type ExchangeIssue, type ExchangeIssueSeverity } from './getExchangeIssue';

type TradingExchangeIssue =
    Exclude<ExchangeIssue['type'], 'price-impact'> | `price-impact-${ExchangeIssueSeverity}`;

export const getTradingExchangeIssue = (
    issue: ExchangeIssue | null,
): TradingExchangeIssue | undefined => {
    if (!issue) {
        return undefined;
    }

    switch (issue.type) {
        case 'price-impact':
            return `price-impact-${issue.severity}`;
        case 'high-risk':
        case 'high-risk-with-price-impact':
        case 'slippage-too-low':
            return issue.type;
        default:
            return exhaustive(issue);
    }
};
