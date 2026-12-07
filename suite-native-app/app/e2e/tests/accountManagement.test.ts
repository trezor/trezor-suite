import { expect as detoxExpect } from 'detox';

import { onboardingCompletedState } from '../fixtures/onboardingCompletedState';
import {
    PRELOADED_BTC_ACCOUNT_LABEL,
    portfolioTrackerBtcAccountState,
} from '../fixtures/portfolioTrackerBtcAccountState';
import { onAccountDetailSettings } from '../pageObjects/accountDetailSettingsActions';
import { onAccountOverview } from '../pageObjects/accountOverviewActions';
import { onAccounts } from '../pageObjects/accountsActions';
import { onHome } from '../pageObjects/homeActions';
import { onTabBar } from '../pageObjects/tabBarActions';
import { openApp, preparePreloadedReduxState } from '../support/setup';

const preloadedState = preparePreloadedReduxState(
    onboardingCompletedState,
    portfolioTrackerBtcAccountState,
);

// @perf
describe('Account management [@noDevice]', () => {
    beforeEach(async () => {
        await openApp({ args: { preloadedState } });
        await onHome.assertPortfolioVisible();
    });

    it('Import account and rename it', async () => {
        await onTabBar.navigateToAccounts();

        const newAccountName = 'BTC Renamed SegWit';
        await onAccounts.openAccountOverview({ accountName: PRELOADED_BTC_ACCOUNT_LABEL });
        await onAccountOverview.openSettings();

        await onAccountDetailSettings.renameAccount({ newAccountName });

        await detoxExpect(element(by.text(newAccountName))).toBeVisible();
    });

    it('Import account and remove it', async () => {
        await onTabBar.navigateToAccounts();
        await onAccounts.openAccountOverview({ accountName: PRELOADED_BTC_ACCOUNT_LABEL });
        await onAccountOverview.openSettings();
        await onAccountDetailSettings.removeAccount();
        await onTabBar.navigateToAccounts();

        await detoxExpect(element(by.text(PRELOADED_BTC_ACCOUNT_LABEL))).not.toExist();
    });
});
