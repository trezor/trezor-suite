import { useMemo } from 'react';

import { AnimatePresence, type MotionProps, motion } from 'framer-motion';

import { events, injectDesktopAnalytics } from '@suite/analytics';
import { isCoinjoinSupportedSymbol } from '@suite/coinjoin';
import { useDevice } from '@suite/device';
import { selectFlag } from '@suite/flags';
import { Translation } from '@suite/intl';
import { ContextMessage } from '@suite/message-system';
import { openModal } from '@suite/modal';
import { selectIsTestnetNetworksEnabled } from '@suite/settings';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { Context } from '@suite-common/message-system';
import { type Network } from '@suite-common/wallet-config';
import {
    changeCoinVisibilityThunk,
    selectDeviceSupportedNetworks,
    selectEnabledNetworks,
    selectShowRediscoverButton,
    startOrRestartDiscoveryThunk,
} from '@suite-common/wallet-core';
import { Box, Button, Column, Switch, Text, Tooltip, motionEasing } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import {
    DeviceModelInternal,
    hasBitcoinOnlyFirmware,
    isBitcoinOnlyDevice,
} from '@trezor/device-utils';
import { CoinIcon } from '@trezor/icons';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { SettingsSection } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';
import {
    FirmwareTypeSuggestion,
    NetworkList,
    NetworkSettingsSearchInput,
    NoNetworkSearchResults,
    SettingsLayout,
    useIsContentBelowBreakpoint,
    useNetworkSettingsSearch,
    useNetworkSupport,
    useSelector,
} from '@trezor/suite';
import { breakpoints } from '@trezor/theme';

const discoveryButtonAnimationConfig: MotionProps = {
    initial: { opacity: 0, y: 16 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: 16 },
    transition: {
        ease: motionEasing.transition,
        duration: 0.2,
        opacity: { duration: 0.35 },
    },
};

export const SettingsCoinsPage = () => {
    const hasContentBelowTabletWidth = useIsContentBelowBreakpoint(breakpoints.tablet);
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const firmwareTypeBannerClosed = useSelector(state =>
        selectFlag(state, 'firmwareTypeBannerClosed'),
    );
    const enabledNetworks = useSelector(selectEnabledNetworks);
    const { supportedMainnets, unsupportedMainnets, supportedTestnets, unsupportedTestnets } =
        useNetworkSupport();
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const { device, isLocked } = useDevice(selectedDeviceKey);
    const showUnsupportedCoins =
        device?.features?.internal_model === DeviceModelInternal.T1B1 &&
        !hasBitcoinOnlyFirmware(device);
    const deviceSupportedNetworkSymbols = useSelector(state =>
        selectDeviceSupportedNetworks(state, device?.key),
    );
    const isDeviceLocked = !!device && isLocked();
    const isDiscoveryButtonVisible = useSelector(state =>
        selectShowRediscoverButton(state, device),
    );
    const useTestnetNetworks = useSelector(selectIsTestnetNetworksEnabled);

    const allSearchableNetworks = useMemo(
        () => [
            ...supportedMainnets,
            ...(useTestnetNetworks ? supportedTestnets : []),
            ...(showUnsupportedCoins ? unsupportedMainnets : []),
            ...(showUnsupportedCoins && useTestnetNetworks ? unsupportedTestnets : []),
        ],
        [
            showUnsupportedCoins,
            supportedMainnets,
            supportedTestnets,
            unsupportedMainnets,
            unsupportedTestnets,
            useTestnetNetworks,
        ],
    );

    const {
        searchQuery,
        hasActiveSearch,
        hasNoSearchResults,
        filterNetworks,
        handleSearchChange,
        handleSearchClear,
    } = useNetworkSettingsSearch(allSearchableNetworks);

    const filteredSupportedMainnets = filterNetworks(supportedMainnets);
    const filteredSupportedTestnets = filterNetworks(supportedTestnets);
    const filteredUnsupportedMainnets = filterNetworks(unsupportedMainnets);
    const filteredUnsupportedTestnets = filterNetworks(unsupportedTestnets);

    const showSupportedMainnets = !hasActiveSearch || filteredSupportedMainnets.length > 0;
    const showSupportedTestnetsSection =
        useTestnetNetworks &&
        supportedTestnets.length > 0 &&
        (!hasActiveSearch || filteredSupportedTestnets.length > 0);
    const showUnsupportedSection =
        showUnsupportedCoins &&
        (unsupportedMainnets.length > 0 ||
            (useTestnetNetworks && unsupportedTestnets.length > 0)) &&
        (!hasActiveSearch ||
            filteredUnsupportedMainnets.length > 0 ||
            filteredUnsupportedTestnets.length > 0);
    const showUnsupportedMainnets =
        unsupportedMainnets.length > 0 &&
        (!hasActiveSearch || filteredUnsupportedMainnets.length > 0);
    const showUnsupportedTestnets =
        useTestnetNetworks &&
        unsupportedTestnets.length > 0 &&
        (!hasActiveSearch || filteredUnsupportedTestnets.length > 0);

    const supportedEnabledNetworks = enabledNetworks.filter(enabledNetwork =>
        deviceSupportedNetworkSymbols.includes(enabledNetwork),
    );

    const bitcoinOnlyFirmware = hasBitcoinOnlyFirmware(device);

    const onlyBitcoinNetworksEnabled =
        !!supportedEnabledNetworks.length &&
        supportedEnabledNetworks.every(symbol => isCoinjoinSupportedSymbol(symbol));
    const bitcoinOnlyDevice = isBitcoinOnlyDevice(device);

    const showFirmwareTypeBanner =
        !firmwareTypeBannerClosed &&
        device &&
        !bitcoinOnlyDevice &&
        (bitcoinOnlyFirmware || (!bitcoinOnlyFirmware && onlyBitcoinNetworksEnabled));

    const onToggle = (symbol: NetworkSymbol, isEnabled?: boolean) => {
        dispatch(
            changeCoinVisibilityThunk({
                symbol,
                shouldBeVisible: isEnabled ?? true,
            }),
        );
    };

    const onSettings = (symbol: NetworkSymbol) => {
        dispatch(openModal({ type: 'advanced-coin-settings', symbol }));
    };

    type RenderRightContentParams = {
        networkSymbol: NetworkSymbol;
        isEnabled: boolean;
    };

    const renderRightContent = ({ networkSymbol, isEnabled }: RenderRightContentParams) => (
        <Switch
            size="medium"
            isChecked={isEnabled}
            data-testid={`@settings/wallet/network/${networkSymbol}/switch`}
            onChange={isChecked => onToggle(networkSymbol, isChecked)}
        />
    );

    const renderNetworkList = (networks: Network[]) => (
        <NetworkList
            deviceKey={selectedDeviceKey}
            networks={networks}
            enabledNetworks={enabledNetworks}
            onClick={onToggle}
            onSettings={onSettings}
            renderRightContent={({ network, isEnabled }) =>
                renderRightContent({
                    networkSymbol: network.symbol,
                    isEnabled,
                })
            }
        />
    );

    const startDiscovery = () => {
        analytics.report({
            type: events.settingsLoadNetworksClickedEvent.name,
            payload: {
                platform: 'desktop',
                origin: 'network-settings',
            },
        });
        dispatch(startOrRestartDiscoveryThunk({ trigger: 'coin-toggle' }));
    };

    return (
        <SettingsLayout>
            <ContextMessage context={Context.getSettings('networks')} />

            <Column gap={16}>
                {showFirmwareTypeBanner && <FirmwareTypeSuggestion deviceKey={device?.key} />}
            </Column>

            <SettingsSection
                hasVerticalLayout={hasContentBelowTabletWidth}
                title={<Translation id="TR_COINS" />}
                icon={CoinIcon}
                hasContainer={false}
            >
                <Column gap={24} width="100%">
                    <NetworkSettingsSearchInput
                        searchQuery={searchQuery}
                        onSearchChange={handleSearchChange}
                        onSearchClear={handleSearchClear}
                    />
                    {hasNoSearchResults ? (
                        <NoNetworkSearchResults />
                    ) : (
                        <Column gap={32} width="100%">
                            {showSupportedMainnets && renderNetworkList(filteredSupportedMainnets)}

                            {showSupportedTestnetsSection && (
                                <Column gap={12} width="100%">
                                    <Text typographyStyle="body-md">
                                        <Translation id="TR_TESTNET_COINS" />
                                    </Text>
                                    {renderNetworkList(filteredSupportedTestnets)}
                                </Column>
                            )}

                            {showUnsupportedSection && (
                                <Column gap={12} width="100%">
                                    <Text typographyStyle="headline-sm">
                                        <Translation id="TR_UNSUPPORTED_COINS" />
                                    </Text>
                                    <Column gap={24} width="100%">
                                        {showUnsupportedMainnets &&
                                            renderNetworkList(filteredUnsupportedMainnets)}
                                        {showUnsupportedTestnets && (
                                            <Column gap={12} width="100%">
                                                <Text typographyStyle="body-md">
                                                    <Translation id="TR_TESTNET_COINS" />
                                                </Text>
                                                {renderNetworkList(filteredUnsupportedTestnets)}
                                            </Column>
                                        )}
                                    </Column>
                                </Column>
                            )}
                        </Column>
                    )}
                </Column>
            </SettingsSection>

            <Box position={{ type: 'fixed', bottom: 16 }}>
                <AnimatePresence>
                    {isDiscoveryButtonVisible && (
                        <motion.div {...discoveryButtonAnimationConfig} key="discover-button">
                            <Tooltip
                                isActive={isDeviceLocked}
                                content={<Translation id="TR_CONNECT_YOUR_DEVICE" />}
                            >
                                <Button
                                    data-testid="@settings-coins/discovery-button"
                                    onClick={startDiscovery}
                                    isDisabled={isDeviceLocked}
                                    isFloating
                                >
                                    <Translation id="TR_DISCOVERY_NEW_COINS" />
                                </Button>
                            </Tooltip>
                        </motion.div>
                    )}
                </AnimatePresence>
            </Box>
        </SettingsLayout>
    );
};
