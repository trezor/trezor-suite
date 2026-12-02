import { onOnboarding } from '../pageObjects/onboardingActions';
import { onSettings } from '../pageObjects/settingsActions';
import { onTabBar } from '../pageObjects/tabBarActions';
import { onTradingResidence } from '../pageObjects/trading/tradingResidenceActions';
import { prepareMessageSystemConfigJws } from '../support/messageSystem';
import { openApp, preparePreloadedReduxState } from '../support/setup';

const messageSystemConfigJws = prepareMessageSystemConfigJws({
    actions: [
        {
            conditions: [],
            message: {
                id: '094db7ac-2f35-4468-9931-61a2908e86d2',
                priority: 1,
                dismissible: false,
                variant: 'info',
                category: 'feature',
                content: {
                    en: 'Placeholder',
                    cs: 'Placeholder',
                    es: 'Placeholder',
                    de: 'Placeholder',
                    fr: 'Placeholder',
                    pt: 'Placeholder',
                },
                feature: [
                    {
                        domain: 'trading.restrictions.residenceWhitelistRequired',
                        flag: true,
                        payload: { allowedCountries: ['CZ', 'US'] },
                    },
                ],
            },
        },
    ],
});

describe('Country selection onboarding [@noDevice @iosOnly]', () => {
    beforeEach(async () => {
        await openApp({
            args: {
                isTradingResidenceWhitelistRequired: true,
                messageSystemConfigJws,
                preloadedState: preparePreloadedReduxState(),
            },
            waitForAppLoaded: false,
        });
        await onOnboarding.finishOnboarding();
        await onTradingResidence.expectOnboardingScreenVisible();
    });

    it('Selects country during onboarding on a fresh app', async () => {
        await onTradingResidence.selectCountry({
            searchValue: 'USA',
            countryName: 'United States of America',
            countryCodeAlpha3: 'USA',
        });

        await onTradingResidence.selectSubdivision({
            subdivisionName: 'California',
            searchValue: 'Calif',
        });

        await onTradingResidence.confirmOnboardingCountrySelection();

        await onTabBar.navigateToTrade();
    });

    it('Sets residence in Settings after skipping onboarding country selection', async () => {
        await onTradingResidence.skipOnboardingCountrySelection();

        await onTabBar.navigateToHome();
        await onTabBar.assertTradingIsNotVisible();
        await onTabBar.navigateToSettings();

        await onSettings.openSection('trading');

        await onTradingResidence.selectCountry({
            searchValue: 'Czech',
            countryName: 'Czechia',
            countryCodeAlpha3: 'CZE',
        });
        await onTradingResidence.confirmSettingsCountrySelection();

        await onTabBar.navigateToTrade();
    });
});
