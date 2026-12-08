import { Locator, Page } from '@playwright/test';
import { readFileSync } from 'fs';

import { TradingTransactionRow } from './transactionRow';
import { step } from '../../common';
import { expect } from '../../testExtends/customMatchers';

type TradingTransactionsTab = 'all' | 'exchange' | 'buy' | 'sell';

export class TradingTransactionsSection {
    readonly menuButton: Locator;
    readonly heading: Locator;
    readonly list: Locator;
    readonly rows: Locator;
    readonly rowDates: Locator;
    readonly emptyState: Locator;
    readonly backToTradeFormButton: Locator;
    readonly typeEmptyState: Locator;
    readonly showAllTradesButton: Locator;
    readonly exportButton: Locator;
    readonly tab: (tradeType: TradingTransactionsTab) => Locator;

    constructor(private page: Page) {
        this.menuButton = page.getByTestId('@trading/menu/wallet-trading-transactions');
        this.heading = page.getByTestId('@trading/page-header/title');
        this.list = page.getByTestId('@trading/transactions/list');
        this.rows = this.list.locator('[data-testid^="@trading/transactions/trade/"]');
        this.rowDates = this.list.getByTestId('@trading/transactions/date');
        this.emptyState = page.getByTestId('@trading/transactions/empty-state');
        this.backToTradeFormButton = page.getByTestId(
            '@trading/transactions/empty-state/back-button',
        );
        this.typeEmptyState = page.getByTestId('@trading/transactions/type-empty-state');
        this.showAllTradesButton = page.getByTestId('@trading/transactions/show-all-trades');
        this.exportButton = page.getByTestId('@trading/transactions/export-button');
        this.tab = tradeType => page.getByTestId(`@trading/transactions/tab/${tradeType}`);
    }

    @step()
    async open() {
        await this.menuButton.click();
        await expect(this.heading).toHaveTranslation('TR_TRADING_LAST_TRANSACTIONS');
    }

    transactionRow(orderId: string): TradingTransactionRow {
        return new TradingTransactionRow(this.page, orderId);
    }

    @step()
    async downloadExportedCsv(): Promise<string> {
        const downloadPromise = this.page.waitForEvent('download');
        await this.exportButton.click();
        const download = await downloadPromise;

        return readFileSync(await download.path(), 'utf-8');
    }
}
