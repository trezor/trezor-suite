import { type ReactNode } from 'react';

import { renderWithStoreProvider } from '@suite-native/test-utils-store';

import { HomeScreen } from './HomeScreen';
import { type HomeScreenState } from './homescreenTypes';

const mockIsFocused = jest.fn(() => true);
const mockIsUnpairingRequired = jest.fn(() => false);
const mockShowSystemUnpairingAlert = jest.fn();
const mockPortfolioAssetsContent = jest.fn(() => null);
const mockPortfolioAssetsNoNetworksConfigured = jest.fn(() => null);
const mockSelectHomeScreenState = jest.fn((): HomeScreenState => 'portfolioContent');

type MockScreenProps = {
    children: ReactNode;
};

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useIsFocused: () => mockIsFocused(),
}));

jest.mock('@suite-native/bluetooth', () => ({
    selectIsBluetoothDeviceOsUnpairingRequired: () => mockIsUnpairingRequired(),
    useBluetoothAlerts: () => ({ showSystemUnpairingAlert: () => mockShowSystemUnpairingAlert() }),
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

describe('HomeScreen', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockIsFocused.mockReturnValue(true);
        mockIsUnpairingRequired.mockReturnValue(false);
    });

    it('shows the unpairing alert once per focus while unpairing is required', async () => {
        mockIsUnpairingRequired.mockReturnValue(true);
        mockIsFocused.mockReturnValue(false);
        const { rerender } = await renderWithStoreProvider(<HomeScreen />);
        expect(mockShowSystemUnpairingAlert).not.toHaveBeenCalled();

        mockIsFocused.mockReturnValue(true);
        await rerender(<HomeScreen />);
        await rerender(<HomeScreen />);
        expect(mockShowSystemUnpairingAlert).toHaveBeenCalledTimes(1);

        mockIsFocused.mockReturnValue(false);
        await rerender(<HomeScreen />);
        mockIsFocused.mockReturnValue(true);
        await rerender(<HomeScreen />);
        expect(mockShowSystemUnpairingAlert).toHaveBeenCalledTimes(2);
    });

    it('renders the portfolio assets when the portfolio has content', async () => {
        mockSelectHomeScreenState.mockReturnValue('portfolioContent');

        await renderWithStoreProvider(<HomeScreen />);

        expect(mockPortfolioAssetsContent).toHaveBeenCalled();
    });

    it('renders the no networks configured state', async () => {
        mockSelectHomeScreenState.mockReturnValue('noNetworkConfigured');

        await renderWithStoreProvider(<HomeScreen />);

        expect(mockPortfolioAssetsNoNetworksConfigured).toHaveBeenCalled();
    });
});
