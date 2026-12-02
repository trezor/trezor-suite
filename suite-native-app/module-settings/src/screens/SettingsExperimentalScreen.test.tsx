import { type EXPERIMENTAL_FEATURES } from '@suite-native/experimental-features';
import { getTranslation } from '@suite-native/intl';
import { SettingsStackRoutes } from '@suite-native/navigation';
import { renderWithStoreProvider } from '@suite-native/test-utils-store';

import { SettingsExperimentalScreen } from './SettingsExperimentalScreen';

let mockExperimentalFeatures: typeof EXPERIMENTAL_FEATURES;

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useRoute: () => ({
        name: SettingsStackRoutes.SettingsExperimental,
        key: SettingsStackRoutes.SettingsExperimental,
        params: {},
    }),
}));

jest.mock('@suite-native/experimental-features', () => ({
    ...jest.requireActual('@suite-native/experimental-features'),
    get EXPERIMENTAL_FEATURES() {
        return mockExperimentalFeatures;
    },
}));

const preloadedState = {
    appSettings: { experimentalFeatures: [] },
    messageSystem: {
        config: null,
        validMessages: { banner: [], context: [], modal: [], feature: [] },
        dismissedMessages: {},
    },
};

describe('SettingsExperimentalScreen', () => {
    const renderSettingsExperimentalScreen = () =>
        renderWithStoreProvider(<SettingsExperimentalScreen />, { preloadedState });

    beforeEach(() => {
        mockExperimentalFeatures = {
            'suite-sync': {
                icon: 'signature',
                titleKey: 'moduleSettings.items.features.suiteSync.title',
                descriptionKey: 'moduleSettings.items.features.suiteSync.subtitle',
            },
        };
    });

    it('should render a row for every configured experimental feature', async () => {
        const { getByText, queryByText } = await renderSettingsExperimentalScreen();

        expect(
            getByText(getTranslation('moduleSettings.items.features.suiteSync.title')),
        ).toBeOnTheScreen();
        expect(
            getByText(getTranslation('moduleSettings.items.features.suiteSync.subtitle')),
        ).toBeOnTheScreen();
        expect(
            queryByText(getTranslation('moduleSettings.experimental.noneAvailable.title')),
        ).toBeNull();
    });

    it('should render the empty state when no experimental feature is configured', async () => {
        mockExperimentalFeatures = {};

        const { getByText, queryByText } = await renderSettingsExperimentalScreen();

        expect(
            getByText(getTranslation('moduleSettings.experimental.noneAvailable.title')),
        ).toBeOnTheScreen();
        expect(
            getByText(getTranslation('moduleSettings.experimental.noneAvailable.subtitle')),
        ).toBeOnTheScreen();
        expect(
            queryByText(getTranslation('moduleSettings.items.features.suiteSync.title')),
        ).toBeNull();
    });
});
