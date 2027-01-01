import { type Locator, type Page } from '@playwright/test';

import { step } from '../../common';
import { expect } from '../../testExtends/customMatchers';

type ClaimAccountParams = {
    symbol: string;
    accountType: string;
    index: number;
};

export class YieldSection {
    readonly earnMenuButton: Locator;
    readonly dashboardContainer: Locator;
    readonly yieldTitle: Locator;
    readonly apyBreakdownSymbols: Locator;
    readonly apyBreakdownDescriptions: Locator;
    readonly apyBreakdownRates: Locator;
    readonly apyBreakdownFooter: Locator;
    readonly claimRewardsButton: Locator;
    readonly claimRewardsAmount: Locator;
    readonly claimSelectAccountModal: Locator;
    readonly claimSelectAccountHeading: Locator;
    readonly claimSelectAccountCloseButton: Locator;
    // Vault detail
    readonly vaultBalance: Locator;
    readonly vaultPositionAmount: Locator;
    readonly vaultDepositNowButton: Locator;
    readonly vaultDepositMoreButton: Locator;
    readonly vaultWithdrawButton: Locator;

    constructor(private readonly page: Page) {
        this.earnMenuButton = this.page.getByTestId('@suite/menu/suite-earn');
        this.dashboardContainer = this.page.getByTestId('@earn/dashboard');
        this.yieldTitle = this.dashboardContainer.getByTestId(
            '@dashboard/dashboard-section/heading',
        );
        this.apyBreakdownSymbols = this.page.getByTestId('@earn/rate-breakdown/symbol');
        this.apyBreakdownDescriptions = this.page.getByTestId('@earn/rate-breakdown/description');
        this.apyBreakdownRates = this.page.getByTestId('@earn/rate-breakdown/rate-percent');
        this.apyBreakdownFooter = this.page.getByTestId('@earn/rate-breakdown/footer');
        this.claimRewardsButton = this.page.getByTestId('@earn/dashboard/claim-rewards-button');
        this.claimRewardsAmount = this.page.getByTestId('@earn/dashboard/claim-rewards-amount');
        this.claimSelectAccountModal = this.page.getByTestId('@modal/earn-claim-select-account');
        this.claimSelectAccountHeading = this.claimSelectAccountModal.getByTestId('@modal/header');
        this.claimSelectAccountCloseButton =
            this.claimSelectAccountModal.getByTestId('@modal/close-button');
        this.vaultBalance = this.page.getByTestId('@earn/yield-vault/balance');
        this.vaultPositionAmount = this.page.getByTestId(
            '@earn/position/info-row/represents/value',
        );
        this.vaultDepositNowButton = this.page.getByTestId('@earn/yield-vault/deposit-now-button');
        this.vaultDepositMoreButton = this.page.getByTestId(
            '@earn/yield-vault/deposit-more-button',
        );
        this.vaultWithdrawButton = this.page.getByTestId('@earn/yield-vault/withdraw-button');
    }

    claimAccountButton({ symbol, accountType, index }: ClaimAccountParams): Locator {
        return this.claimSelectAccountModal.getByTestId(
            `@earn/claim-select-account/account/${symbol}-${accountType}-${index}`,
        );
    }

    claimAccountRewardAmounts(account: ClaimAccountParams): Locator {
        return this.claimAccountButton(account).getByTestId(
            '@earn/claim-select-account/reward-amounts',
        );
    }

    claimAccountFiatAmount(account: ClaimAccountParams): Locator {
        return this.claimAccountButton(account).getByTestId(
            '@earn/claim-select-account/fiat-amount',
        );
    }

    opportunityRow(vaultId: string): Locator {
        return this.dashboardContainer.getByTestId(`@earn/dashboard/yield-opportunity/${vaultId}`);
    }

    apyPercentage(vaultId: string): Locator {
        return this.opportunityRow(vaultId).getByTestId('@earn/dashboard/apy-percentage');
    }

    potentialRewards(vaultId: string): Locator {
        return this.opportunityRow(vaultId).getByTestId('@earn/dashboard/potential-rewards');
    }

    @step()
    async hoverApyPercentage(vaultId: string) {
        await this.apyPercentage(vaultId).hover();
    }

    // Opens the vault from its row on the Earn dashboard, which leads straight to the only account
    // of the network. The click lands on the vault's icon, clear of an open rate tooltip.
    @step()
    async openVault(vaultId: string) {
        await this.opportunityRow(vaultId).click({ position: { x: 24, y: 24 } });
        await expect(this.vaultBalance).toBeVisible();
    }
}
