import React, { useCallback } from 'react';
import { useSelector } from 'react-redux';

import { useFocusEffect } from '@react-navigation/native';

import { selectSelectedDeviceKey } from '@suite-common/device';
import {
    selectIsBluetoothDeviceOsUnpairingRequired,
    useBluetoothAlerts,
} from '@suite-native/bluetooth';
import { DeviceManagerScreenHeader } from '@suite-native/device-manager';
import { Screen } from '@suite-native/navigation';
import { ScreenPerformanceRoot, useIsHomeScreenReady } from '@suite-native/performance-metrics';
import { exhaustive } from '@trezor/type-utils';

import { DiscoveryNotFinished } from './components/DiscoveryNotFinished';
import { EmptyPortfolioCrossroads } from './components/EmptyPortfolioCrossroads';
import { EmptyPortfolioTrackerState } from './components/EmptyPortfolioTrackerState';
import { FirmwareUpdateRequiredDeviceState } from './components/FirmwareUpdateRequiredDeviceState';
import { PortfolioAssetsContent } from './components/PortfolioAssets/PortfolioAssetsContent';
import { PortfolioAssetsNoNetworksConfigured } from './components/PortfolioAssets/PortfolioAssetsNoNetworksConfigured';
import { UninitializedConnectedDeviceState } from './components/UninitializedConnectedDeviceState';
import { type HomeScreenRootState, selectHomeScreenState } from './homescreenSelectors';
import { type HomeScreenState } from './homescreenTypes';
import { useShowAutoEjectAlert } from './useShowAutoEjectAlert';

type HomeScreenContentProps = {
    homeScreenState: HomeScreenState;
};

const HomeScreenContent = ({ homeScreenState }: HomeScreenContentProps) => {
    switch (homeScreenState) {
        case 'emptyPortfolioCrossroads':
            return <EmptyPortfolioCrossroads />;
        case 'emptyPortfolioTracker':
            return <EmptyPortfolioTrackerState />;
        case 'uninitializedDevice':
        case 'deviceChecksRequired':
            return <UninitializedConnectedDeviceState />;
        case 'firmwareUpdateRequired':
            return <FirmwareUpdateRequiredDeviceState />;
        case 'noNetworkConfigured':
            return <PortfolioAssetsNoNetworksConfigured />;
        case 'discoveryNotFinished':
            return <DiscoveryNotFinished />;
        case 'portfolioContent':
            return <PortfolioAssetsContent />;
        default:
            return exhaustive(homeScreenState);
    }
};

export const HomeScreen = () => {
    const { showSystemUnpairingAlert } = useBluetoothAlerts();
    const isScreenReady = useIsHomeScreenReady();

    const homeScreenState = useSelector((state: HomeScreenRootState) =>
        selectHomeScreenState(state, selectSelectedDeviceKey(state)),
    );
    const isBluetoothDeviceOsUnpairingRequired = useSelector(
        selectIsBluetoothDeviceOsUnpairingRequired,
    );
    const isPortfolioContentVisible = homeScreenState === 'portfolioContent';
    const isScrollable = !isPortfolioContentVisible;

    useFocusEffect(
        useCallback(() => {
            if (isBluetoothDeviceOsUnpairingRequired) {
                showSystemUnpairingAlert();
            }
        }, [isBluetoothDeviceOsUnpairingRequired, showSystemUnpairingAlert]),
    );

    useShowAutoEjectAlert();

    return (
        <ScreenPerformanceRoot screen="home" isReady={isScreenReady}>
            <Screen
                header={<DeviceManagerScreenHeader />}
                isScrollable={isScrollable}
                noHorizontalPadding={isPortfolioContentVisible}
                noBottomPadding={!isScrollable}
            >
                <HomeScreenContent homeScreenState={homeScreenState} />
            </Screen>
        </ScreenPerformanceRoot>
    );
};
