import { useRoute } from '@react-navigation/native';

import { initialWalletSettingsState } from '@suite-common/wallet-core';
import { bannerFlagsInitialState, bannerFlagsReducer } from '@suite-native/banners';
import { getTranslation, localeReducer } from '@suite-native/intl';
import { AssetsStackRoutes } from '@suite-native/navigation';
import {
    createLightStore,
    createStaticReducer,
    fireEvent,
    renderWithStoreProvider,
    screen,
    waitFor,
} from '@suite-native/test-utils-store';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';

import { AssetDetailLimitedHistoryBanner } from './AssetDetailLimitedHistoryBanner';

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useRoute: jest.fn(),
}));

const renderBanner = async (
    networkSymbol: NetworkSymbol,
    bannerFlags = bannerFlagsInitialState,
) => {
    jest.mocked(useRoute).mockReturnValue({
        key: AssetsStackRoutes.AssetDetail,
        name: AssetsStackRoutes.AssetDetail,
        params: { networkSymbol },
    });
    const store = createLightStore({
        reducer: {
            bannerFlags: bannerFlagsReducer,
            locale: localeReducer,
            wallet: createStaticReducer({ settings: initialWalletSettingsState }),
        },
        preloadedState: { bannerFlags },
    });

    await renderWithStoreProvider(<AssetDetailLimitedHistoryBanner />, { services: { store } });
};

describe('AssetDetailLimitedHistoryBanner', () => {
    it.each([
        ['xlm', 'stellarLimitedHistoryBanner'],
        ['sol', 'solanaLimitedHistoryBanner'],
    ] as const)('shows the %s banner until dismissed', async (symbol, bannerId) => {
        await renderBanner(asNetworkSymbol(symbol));

        expect(screen.getByText(getTranslation(`banner.${bannerId}.title`))).toBeTruthy();

        fireEvent.press(screen.getByText(getTranslation(`banner.${bannerId}.confirmButton`)));

        await waitFor(() =>
            expect(screen.queryByText(getTranslation(`banner.${bannerId}.title`))).toBeNull(),
        );
    });

    it.each([
        ['xlm', 'isStellarLimitedHistoryBannerClosed'],
        ['sol', 'isSolanaLimitedHistoryBannerClosed'],
    ] as const)('renders nothing for %s once dismissed earlier', async (symbol, flag) => {
        await renderBanner(asNetworkSymbol(symbol), { ...bannerFlagsInitialState, [flag]: true });

        expect(screen.toJSON()).toBeNull();
    });

    it.each(['btc', 'eth'])('renders nothing for %s, which has full history', async symbol => {
        await renderBanner(asNetworkSymbol(symbol));

        expect(screen.toJSON()).toBeNull();
    });
});
