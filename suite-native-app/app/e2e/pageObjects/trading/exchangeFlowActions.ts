import { TradingActions } from './TradingActions';
import { waitForEnabled, waitForVisible, waitToHaveRegex } from '../../support/utils';

type ExchangeFlowStep = 'preview' | 'approval' | 'revoke';

class ExchangeFlowActions extends TradingActions {
    constructor() {
        super('exchange');
    }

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

    async goToTransactionReview(step: ExchangeFlowStep) {
        const button = element(by.id(`@trading/exchange-${step}/continue-button`));
        await waitForEnabled(button, { timeout: this.DOUBLE_LONG_TIMEOUT });
        await button.tap();
    }
}

export const exchangeFlowActions = new ExchangeFlowActions();
