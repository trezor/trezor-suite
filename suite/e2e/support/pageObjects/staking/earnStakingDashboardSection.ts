import { Locator, Page } from '@playwright/test';

import { NetworkSymbol } from '@trezor/network-module-types';

// The staking part of the Earn dashboard: one row per network that can be staked on, and the
// header total above them.
export class EarnStakingDashboardSection {
    readonly totalBalance: Locator;
    readonly rateBreakdownDescription: Locator;
    readonly opportunityRow = (symbol: NetworkSymbol) =>
        this.page.getByTestId(`@earn/dashboard/staking-opportunity/${symbol}`);
    readonly rateOf = (row: Locator) => row.getByTestId('@earn/dashboard/staking-rate');
    readonly potentialRewardsOf = (row: Locator) =>
        row.getByTestId('@earn/dashboard/potential-rewards');
    readonly activateButtonOf = (row: Locator) => row.getByRole('button');

    constructor(private readonly page: Page) {
        this.totalBalance = this.page.getByTestId('@earn/dashboard/total-balance');
        this.rateBreakdownDescription = this.page.getByTestId('@earn/rate-breakdown/description');
    }
}
