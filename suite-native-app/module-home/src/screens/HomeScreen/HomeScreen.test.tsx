import { type ReactNode } from 'react';

import { type BluetoothAlertsDep } from '@suite-native/bluetooth';
import { renderWithStoreProvider } from '@suite-native/test-utils-store';
import { createMockDeps } from '@trezor/dependency-injection';

import { HomeScreen } from './HomeScreen';
import { type HomeScreenState } from './homescreenTypes';

const mockIsFocused = jest.fn(() => true);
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

const services = createMockDeps<BluetoothAlertsDep>({
    bluetoothAlerts: {
        showSystemUnpairingAlert: () => undefined,
        showConnectionStatus: null,
        showPairingStatus: null,
    },
});

const renderHomeScreen = (unpairingRequired = false) =>
    renderWithStoreProvider(<HomeScreen />, {
        services,
        preloadedState: {
            bluetooth: {
                isDeviceOsUnpairingRequired: unpairingRequired ? { isRequired: true } : null,
            },
        },
    });

describe('HomeScreen', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockIsFocused.mockReturnValue(true);
    });

    it('shows the unpairing alert once per focus while unpairing is required', async () => {
        mockIsFocused.mockReturnValue(false);
        const { rerender } = await renderHomeScreen(true);
        expect(services.bluetoothAlerts.showSystemUnpairingAlert).not.toHaveBeenCalled();

        mockIsFocused.mockReturnValue(true);
        await rerender(<HomeScreen />);
        await rerender(<HomeScreen />);
        expect(services.bluetoothAlerts.showSystemUnpairingAlert).toHaveBeenCalledTimes(1);

        mockIsFocused.mockReturnValue(false);
        await rerender(<HomeScreen />);
        mockIsFocused.mockReturnValue(true);
        await rerender(<HomeScreen />);
        expect(services.bluetoothAlerts.showSystemUnpairingAlert).toHaveBeenCalledTimes(2);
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
