import { useSelector } from 'react-redux';

import { useAtomValue } from 'jotai';

import {
    type AssetTableState,
    selectWalletAssetHoldingAccountKeys,
    selectWalletAssetKey,
} from '@suite-common/assets';
import { type DeviceRootState, selectIsPortfolioTrackerDevice } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { type TokenAddress } from '@suite-common/tokens';
import { getNetwork } from '@suite-common/wallet-config';
import {
    type WrappedNativeFlowType,
    getWrappedNativeTokenEntries,
} from '@suite-common/wallet-core';
import { VStack } from '@suite-native/atoms';
import {
    YieldDisabledAlert,
    useMessageSystemWrappedNative,
    useWrappedNativeFirmwareUpdateAlert,
} from '@suite-native/earn';
import { type IconName } from '@suite-native/icons';
import { Translation, type TxKeyPath } from '@suite-native/intl';
import { isDevUtilsEnabledAtom } from '@suite-native/storage';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { AssetSettingsAction } from './AssetSettingsAction';
import { useNavigateToWrappedNativeFlow } from './useNavigateToWrappedNativeFlow';

export const WRAPPED_NATIVE_ACTIONS = {
    wrap: { labelId: 'earn.wrapNativeToken.entryButton', iconName: 'arrowURightDown' },
    unwrap: { labelId: 'earn.unwrapNativeToken.entryButton', iconName: 'arrowUUpLeft' },
} as const satisfies Record<WrappedNativeFlowType, { labelId: TxKeyPath; iconName: IconName }>;

// Wrap is offered only on the coin and Unwrap only on its wrapped token, so the asset decides the flow.
export const getWrapAssetFlow = (tokenContract?: TokenAddress): WrappedNativeFlowType =>
    tokenContract === undefined ? 'wrap' : 'unwrap';

type AssetSettingsWrapAssetActionProps = {
    deviceKey: DeviceKey | undefined;
    networkSymbol: NetworkSymbol;
    tokenContract?: TokenAddress;
    onOpenAccountsList: () => void;
    onClose: () => void;
};

export const AssetSettingsWrapAssetAction = ({
    deviceKey,
    networkSymbol,
    tokenContract,
    onOpenAccountsList,
    onClose,
}: AssetSettingsWrapAssetActionProps) => {
    const flow = getWrapAssetFlow(tokenContract);
    const assetKey = useSelector((state: AssetTableState) =>
        selectWalletAssetKey(state, networkSymbol, tokenContract),
    );
    const holdingAccountKeys = useSelector((state: AssetTableState) =>
        selectWalletAssetHoldingAccountKeys(state, assetKey, deviceKey),
    );
    const isPortfolioTrackerDevice = useSelector((state: DeviceRootState) =>
        selectIsPortfolioTrackerDevice(state, deviceKey),
    );
    const isDevUtilsEnabled = useAtomValue(isDevUtilsEnabledAtom);
    const { isDisabled, content, variant } = useMessageSystemWrappedNative(flow);
    const { isFirmwareSupported, showFirmwareUpdateAlert } =
        useWrappedNativeFirmwareUpdateAlert(deviceKey);
    const navigateToWrapFlow = useNavigateToWrappedNativeFlow(networkSymbol);

    const wrappedNativeFlowEntry = getWrappedNativeTokenEntries({
        isDebugModeActive: isDevUtilsEnabled,
        isPortfolioTrackerDevice,
        isUnwrapDisabled: isDisabled,
        isWrapDisabled: isDisabled,
        networkType: getNetwork(networkSymbol).networkType,
        symbol: networkSymbol,
        tokenContract,
    })[flow];

    if (!wrappedNativeFlowEntry.isDisplayed || holdingAccountKeys.length === 0) {
        return null;
    }

    const handlePress = () => {
        if (!isFirmwareSupported) {
            onClose();
            showFirmwareUpdateAlert();

            return;
        }

        if (holdingAccountKeys.length === 1) {
            const [onlyAccountKey] = holdingAccountKeys;

            if (onlyAccountKey !== undefined) {
                onClose();
                navigateToWrapFlow(flow, onlyAccountKey);

                return;
            }
        }

        onOpenAccountsList();
    };

    const { iconName, labelId } = WRAPPED_NATIVE_ACTIONS[flow];

    return (
        <VStack spacing="sp12">
            {wrappedNativeFlowEntry.isDisabled && (
                <YieldDisabledAlert type={flow} content={content} variant={variant} />
            )}
            <AssetSettingsAction
                iconName={iconName}
                label={<Translation id={labelId} />}
                onPress={handlePress}
                isDisabled={wrappedNativeFlowEntry.isDisabled}
                testID={`@asset-detail/settings/${flow}-button`}
            />
        </VStack>
    );
};
