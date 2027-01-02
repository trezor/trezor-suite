import { expect as detoxExpect } from 'detox';

import { getTranslation } from '@suite-native/intl';

import { onboardingCompletedState } from '../fixtures/onboardingCompletedState';
import { portfolioTrackerUSDCTokenAccountState } from '../fixtures/portfolioTrackerUSDCTokenAccountState';
import { onTabBar } from '../pageObjects/tabBarActions';
import { openApp, preparePreloadedReduxState } from '../support/setup';
import { scrollUntilVisible, waitForVisible } from '../support/utils';

const preloadedState = preparePreloadedReduxState(
    onboardingCompletedState,
    portfolioTrackerUSDCTokenAccountState,
);

describe('Earn with an imported account [@noDevice @androidOnly]', () => {
    it('shows the portfolio tracker restriction for Solana staking and returns to Earn', async () => {
        await openApp({ args: { preloadedState } });
        await onTabBar.navigateToEarn();

        const solana = element(by.label('SOL').withAncestor(by.id('@screen/Earn')));
        await scrollUntilVisible(solana);
        await solana.tap();

        const notice = element(
            by.text(getTranslation('earn.portfolioTracker.alert.watchOnlyWalletTitle')),
        );
        await waitForVisible(notice);
        await element(by.text(getTranslation('generic.buttons.gotIt'))).tap();

        await waitFor(notice).not.toExist().withTimeout(5000);
        await detoxExpect(solana).toBeVisible();
    });
});
