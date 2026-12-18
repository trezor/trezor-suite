import { expect as detoxExpect } from 'detox';

import { joinAmountWithSymbol } from '@suite-common/formatters';
import { PROTO } from '@trezor/connect';

import { onboardingCompletedState } from '../fixtures/onboardingCompletedState';
import { portfolioTrackerBtcAccountState } from '../fixtures/portfolioTrackerBtcAccountState';
import { onHome } from '../pageObjects/homeActions';
import { onSettings } from '../pageObjects/settingsActions';
import { onTabBar } from '../pageObjects/tabBarActions';
import { openApp, preparePreloadedReduxState } from '../support/setup';
import { waitForVisible } from '../support/utils';

const preloadedState = preparePreloadedReduxState(
    portfolioTrackerBtcAccountState,
    onboardingCompletedState,
);

describe('App Settings - persistence [@noDevice]', () => {
    beforeEach(async () => {
        await openApp({ args: { preloadedState } });
        await onHome.assertPortfolioVisible();
    });

    // Changing the settings, an app restart and checks on two tabs take over 120 s on the CI
    // iOS simulator.
    it('Localization settings persist after restarting the app', async () => {
        const fiatInCZKRegex = /^.*CZK.*$/i;

        await onTabBar.navigateToSettings();
        await onSettings.openSection('preferences');
        await onSettings.changeLocalizationCurrency('czk');
        await onSettings.changeBitcoinUnits(PROTO.AmountUnit.SATOSHI);
        await onTabBar.tapBackButton();
        await onTabBar.navigateToHome();
        // Also gives the changed settings time to be persisted before the app is terminated.
        await waitForVisible(by.text(fiatInCZKRegex));

        await device.terminateApp();
        // Rehydrate saved state without wiping storage or injecting the initial fixture again.
        await openApp({ newInstance: true, wipeData: false });
        await onHome.assertPortfolioVisible();

        await waitForVisible(by.text(fiatInCZKRegex));
        await onTabBar.navigateToAccounts();
        await detoxExpect(element(by.text(joinAmountWithSymbol('0', 'sat')))).toBeVisible();
    }, 180_000);
});
