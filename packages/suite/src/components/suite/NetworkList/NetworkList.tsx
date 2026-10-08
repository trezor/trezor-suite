import { type ReactNode } from 'react';

import { useDevice } from '@suite/device';
import { Translation } from '@suite/intl';
import { getCoinUnavailabilityMessage } from '@suite-common/suite-utils';
import { type Network } from '@suite-common/wallet-config';
import { selectBlockchainState, useNetworkRepresentativeAssets } from '@suite-common/wallet-core';
import { Column, Tooltip } from '@trezor/components';
import { getFirmwareVersion, isDeviceInBootloaderMode } from '@trezor/device-utils';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { breakpoints } from '@trezor/theme';
import { versionUtils } from '@trezor/utils';

import { useDiscovery } from '#src/hooks/suite/useDiscovery';
import { useSelector } from '#src/hooks/suite/useSelector';
import { useResponsiveContext } from '#src/support/suite/ResponsiveContext';

import { NetworkCard } from './NetworkCard';
import { getBackendStatus } from './getBackendStatus';

export type NetworkListProps = {
    networks: Network[];
    enabledNetworks?: NetworkSymbol[];
    isCardClickable?: boolean;
    onClick?: (symbol: NetworkSymbol, isEnabled: boolean) => void;
    onSettings?: (symbol: NetworkSymbol) => void;
    renderRightContent?: (params: {
        network: Network;
        isEnabled: boolean;
        onClick: () => void;
    }) => ReactNode;
    getIsSettingsVisible?: (params: { network: Network; isEnabled: boolean }) => boolean;
    showRepresentativeAssets?: boolean;
    /**
     * When `true`, toggles stay enabled regardless of device/UI lock state and the
     * "Loading accounts" tooltip is not shown. Intended for callers that only stage
     * changes locally and apply them explicitly.
     */
    ignoreDeviceLock?: boolean;
    /**
     * When `true`, toggles stay enabled regardless of device/UI lock state, like `ignoreDeviceLock`,
     * and also regardless of running discovery, allowing queuing of multiple assets/networks.
     * TODO maybe it could be unified in https://github.com/trezor/trezor-suite/issues/31779
     */
    ignoreDiscoveryLock?: boolean;
};

export const NetworkList = ({
    networks,
    enabledNetworks,
    isCardClickable = true,
    onClick,
    onSettings,
    renderRightContent,
    getIsSettingsVisible,
    showRepresentativeAssets = true,
    ignoreDiscoveryLock = false,
    ignoreDeviceLock = false,
}: NetworkListProps) => {
    const { device, isLocked } = useDevice();
    const blockchain = useSelector(selectBlockchainState);
    const { isDiscoveryRunning } = useDiscovery();
    const { contentWidth } = useResponsiveContext();
    const areAssetsVisible =
        showRepresentativeAssets &&
        contentWidth !== undefined &&
        contentWidth >= breakpoints.mobile;
    const representativeAssets = useNetworkRepresentativeAssets(networks, areAssetsVisible);
    const isDeviceLocked =
        !ignoreDeviceLock &&
        !!device &&
        isLocked(true) &&
        !(ignoreDiscoveryLock && isDiscoveryRunning);
    const lockedTooltip = isDeviceLocked ? 'TR_DISABLED_SWITCH_TOOLTIP' : null;
    const discoveryTooltip =
        !ignoreDeviceLock && !ignoreDiscoveryLock && isDiscoveryRunning
            ? 'TR_LOADING_ACCOUNTS'
            : null;

    const deviceModelInternal = device?.features?.internal_model;
    const isBootloaderMode = isDeviceInBootloaderMode(device);
    const firmwareVersion = getFirmwareVersion(device);

    const deviceDisplayName = device?.name;

    return (
        <Column gap={12} width="100%">
            {networks.map(network => {
                const { symbol, name, support } = network;
                const blockchainInfo = blockchain[symbol];
                const backendStatus = blockchainInfo?.backends.selected
                    ? getBackendStatus(blockchainInfo)
                    : undefined;

                const firmwareSupportRestriction =
                    deviceModelInternal && support?.[deviceModelInternal];
                const isSupportedByApp =
                    !firmwareVersion ||
                    !firmwareSupportRestriction ||
                    versionUtils.isNewerOrEqual(firmwareVersion, firmwareSupportRestriction);

                const unavailableReason = isSupportedByApp
                    ? device?.unavailableCapabilities?.[symbol]
                    : 'update-required';

                const isEnabled = !!enabledNetworks?.includes(symbol);
                const showSettings = getIsSettingsVisible?.({ network, isEnabled }) ?? true;

                const isDisabled = isDeviceLocked;
                const unavailabilityTooltip =
                    !!unavailableReason &&
                    !isBootloaderMode &&
                    getCoinUnavailabilityMessage(unavailableReason);
                const tooltipString = discoveryTooltip || lockedTooltip || unavailabilityTooltip;

                return (
                    <Tooltip
                        key={symbol}
                        placement="top"
                        isActive={!!tooltipString}
                        content={
                            tooltipString && (
                                <Translation
                                    id={tooltipString}
                                    values={{
                                        deviceDisplayName,
                                    }}
                                />
                            )
                        }
                    >
                        <NetworkCard
                            symbol={symbol}
                            name={name}
                            backendStatus={backendStatus}
                            isDisabled={isDisabled}
                            isEnabled={isEnabled}
                            isCardClickable={isCardClickable}
                            onClick={onClick}
                            onSettings={showSettings ? onSettings : undefined}
                            representativeAssets={representativeAssets.get(symbol)}
                            rightContent={renderRightContent?.({
                                network,
                                isEnabled,
                                onClick: () => onClick?.(symbol, !isEnabled),
                            })}
                        />
                    </Tooltip>
                );
            })}
        </Column>
    );
};
