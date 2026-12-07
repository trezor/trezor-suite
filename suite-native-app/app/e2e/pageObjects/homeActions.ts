import { expect as detoxExpect } from 'detox';

import { scrollUntilVisible, waitForVisible } from '../support/utils';

type AssertIsDiscreetModeEnabledParams = {
    visibleAmount: string;
    redactedAmount: string;
};

class HomeActions {
    async waitForScreen() {
        await waitForVisible(by.id('@screen/Home'));
    }

    async waitForDiscoveryComplete() {
        await waitForVisible(by.id('@home/portfolio-assets/total-balance'), { timeout: 60_000 });
        await waitFor(element(by.id('@home/portfolio-assets/loading-skeleton')))
            .not.toExist()
            .withTimeout(60_000);
    }

    async assertPortfolioVisible() {
        await waitForVisible(by.id('@home/portfolio-assets'));
    }

    async assertTotalBalance(balance: string | RegExp) {
        await waitForVisible(
            by.text(balance).withAncestor(by.id('@home/portfolio-assets/total-balance')),
        );
    }

    async assertEmptyPortfolio() {
        await this.waitForDiscoveryComplete();
        await scrollUntilVisible(element(by.id('@home/portfolio-assets/empty-state')), {
            scrollViewTestId: '@home/portfolio-assets',
        });
    }

    async tapGetStartedButton() {
        await element(by.id('@home/get-started-button')).tap();
    }

    async assertIsDiscreetModeDisabled(visibleAmount: string) {
        await this.assertTotalBalance(visibleAmount);
        await detoxExpect(
            element(
                by.id('discreet-text').withAncestor(by.id('@home/portfolio-assets/total-balance')),
            ),
        ).not.toExist();
    }

    async assertIsDiscreetModeEnabled({
        visibleAmount,
        redactedAmount,
    }: AssertIsDiscreetModeEnabledParams) {
        const concealedAmount = element(
            by.id('discreet-text').withAncestor(by.id('@home/portfolio-assets/total-balance')),
        );
        await waitForVisible(concealedAmount);
        await this.assertTotalBalance(redactedAmount);
        await detoxExpect(
            element(
                by.text(visibleAmount).withAncestor(by.id('@home/portfolio-assets/total-balance')),
            ),
        ).not.toExist();
    }
}

export const onHome = new HomeActions();
