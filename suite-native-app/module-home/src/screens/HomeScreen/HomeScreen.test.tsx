import { type ReactNode } from 'react';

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

jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    selectBaseCurrency: () => 'usd',
    selectBitcoinAmountUnit: () => 0,
    selectIsDiscoveredDeviceAccountless: () => false,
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

jest.mock('./useHomeRefreshControl', () => ({
    useHomeRefreshControl: () => undefined,
}));

jest.mock('./useShowAutoEjectAlert', () => ({
    useShowAutoEjectAlert: () => undefined,
}));

describe('HomeScreen', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('renders the portfolio assets when the portfolio has content', async () => {
        mockSelectHomeScreenState.mockReturnValue('portfolioContent');

        await renderWithStoreProvider(<HomeScreen />);

        expect(mockPortfolioAssetsContent).toHaveBeenCalled();
    });

    it('renders the no networks configured state with the portfolio balance', async () => {
        mockSelectHomeScreenState.mockReturnValue('noNetworkConfigured');

        await renderWithStoreProvider(<HomeScreen />);

        expect(mockPortfolioAssetsNoNetworksConfigured).toHaveBeenCalled();
    });
});
