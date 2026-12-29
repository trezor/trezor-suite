import { TradingActions } from './TradingActions';

class SellPreviewActions extends TradingActions {
    constructor() {
        super('sell-preview');
    }

    async continueToProvider() {
        await this.getElementById('continue-button').tap();
    }
}

export const sellPreviewActions = new SellPreviewActions();
