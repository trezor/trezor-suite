import { type ReactNode } from 'react';

import { deviceInitialState } from '@suite-common/device';
import { renderWithStoreProvider } from '@suite-native/test-utils-store';

import { HomeScreen } from './HomeScreen';
import { type HomeScreenState } from './homescreenTypes';

const mockPortfolioAssetsContent = jest.fn(() => null);
const mockPortfolioAssetsNoNetworksConfigured = jest.fn(() => null);
const mockSelectHomeScreenState = jest.fn((): HomeScreenState => 'portfolioContent');

type MockScreenProps = {
    children: ReactNode;
};

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useFocusEffect: () => undefined,
}));

jest.mock('@suite-native/bluetooth', () => ({
    selectIsBluetoothDeviceOsUnpairingRequired: () => false,
    useBluetoothAlerts: () => ({ showSystemUnpairingAlert: () => undefined }),
}));

jest.mock('@suite-native/device-manager', () => ({
    DeviceManagerScreenHeader: () => null,
}));

jest.mock('@suite-native/navigation', () => ({
    Screen: ({ children }: MockScreenProps) => children,
}));

jest.mock('./components/EmptyPortfolioCrossroads', () => ({
    EmptyPortfolioCrossroads: () => null,
}));

jest.mock('./components/PortfolioAssets/PortfolioAssetsNoNetworksConfigured', () => ({
    PortfolioAssetsNoNetworksConfigured: () => {
        mockPortfolioAssetsNoNetworksConfigured();

        return null;
    },
}));

jest.mock('./components/PortfolioAssets/PortfolioAssetsContent', () => ({
    PortfolioAssetsContent: () => {
        mockPortfolioAssetsContent();

        return null;
    },
}));

jest.mock('./homescreenSelectors', () => ({
    selectHomeScreenState: () => mockSelectHomeScreenState(),
}));

jest.mock('./useShowAutoEjectAlert', () => ({
    useShowAutoEjectAlert: () => undefined,
}));

const renderHomeScreen = () =>
    renderWithStoreProvider(<HomeScreen />, { preloadedState: { device: deviceInitialState } });

describe('HomeScreen', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('renders the portfolio assets when the portfolio has content', async () => {
        mockSelectHomeScreenState.mockReturnValue('portfolioContent');

        await renderHomeScreen();

        expect(mockPortfolioAssetsContent).toHaveBeenCalled();
    });

    it('renders the no networks configured state', async () => {
        mockSelectHomeScreenState.mockReturnValue('noNetworkConfigured');

        await renderHomeScreen();

        expect(mockPortfolioAssetsNoNetworksConfigured).toHaveBeenCalled();
    });
});
