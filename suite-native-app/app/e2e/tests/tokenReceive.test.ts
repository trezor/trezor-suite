import { expect as detoxExpect } from 'detox';

import { getTranslation } from '@suite-native/intl';

import { tokenReceiveTokenUSDC } from '../fixtures/connect/tokenReceiveAccountInfoUSDC';
import { onboardingCompletedState } from '../fixtures/onboardingCompletedState';
import {
    PRELOADED_TOKEN_ACCOUNT_LABEL,
    portfolioTrackerUSDCTokenAccount,
    portfolioTrackerUSDCTokenAccountState,
} from '../fixtures/portfolioTrackerUSDCTokenAccountState';
import { onAccountOverview } from '../pageObjects/accountOverviewActions';
import { onAccountReceive } from '../pageObjects/accountReceiveActions';
import { onAccounts } from '../pageObjects/accountsActions';
import { onAssetDetail } from '../pageObjects/assetDetailActions';
import { onTabBar } from '../pageObjects/tabBarActions';
import { openApp, preparePreloadedReduxState } from '../support/setup';

const preloadedState = preparePreloadedReduxState(
    onboardingCompletedState,
    portfolioTrackerUSDCTokenAccountState,
);

describe('Token Receive [@noDevice]', () => {
    beforeEach(async () => {
        await openApp({ args: { preloadedState } });
    });

    it('Preserves token context when a positive-balance token has no fetched transactions', async () => {
        await onTabBar.navigateToAccounts();
        await onAccounts.openAccountOverview({ accountName: PRELOADED_TOKEN_ACCOUNT_LABEL });
        await onAccountOverview.openToken(tokenReceiveTokenUSDC.name);

        await onAssetDetail.scrollToElement(
            element(by.text(getTranslation('transactions.emptyState.title'))),
        );

        await onAssetDetail.openReceive();
        await onAccountReceive.waitForScreen();
        await onAccountReceive.verifyHeaderTokenSymbol(tokenReceiveTokenUSDC.symbol);
        const receiveScreen = by.id('@screen/ReceiveAddress');
        await detoxExpect(
            element(
                by
                    .id('@receive/qr-code-token-icon')
                    .withAncestor(receiveScreen)
                    .withDescendant(
                        by.label(
                            `${portfolioTrackerUSDCTokenAccount.symbol}:${tokenReceiveTokenUSDC.contract}`,
                        ),
                    ),
            ),
        ).toBeVisible();
    });
});
