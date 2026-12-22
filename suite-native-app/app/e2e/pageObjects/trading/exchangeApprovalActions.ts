import { TradingActions } from './TradingActions';
import { waitForEnabled, waitForVisible, waitToHaveRegex } from '../../support/utils';

class ExchangeApprovalActions extends TradingActions {
    // All swap steps share the exchange flow screen.
    getScreen() {
        return element(by.id('@screen/TradingExchangeFlow'));
    }

    async expectScreenToBeVisible() {
        await waitForVisible(this.getScreen());
    }

    async waitForFeesToLoad() {
        await waitToHaveRegex(by.id('@transactionManagement/fee-base-amount'), /\d/, {
            timeout: this.DOUBLE_LONG_TIMEOUT,
        });
    }

    async goToOutputsReview() {
        const button = this.getElementById('continue-button');
        await waitForEnabled(button, { timeout: this.DOUBLE_LONG_TIMEOUT });
        await button.tap();
    }
}

export const exchangeApprovalActions = new ExchangeApprovalActions('exchange-approval');

export const exchangeRevokeActions = new ExchangeApprovalActions('exchange-revoke');
