import { useCallback, useState } from 'react';
import { useSelector } from 'react-redux';

import { useFocusEffect } from '@react-navigation/native';

import { type DeviceRootState, selectIsPortfolioTrackerDevice } from '@suite-common/device';
import { selectCurrentFreshAddress } from '@suite-common/receive';
import { type DeviceKey } from '@suite-common/suite-types';
import { type TokenAddress } from '@suite-common/tokens';
import { type AccountsRootState, selectDeviceKeyByAccountKey } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import {
    AccountDiscoveryFailedBanner,
    type NativeAccountsRootState,
    selectIsAccountDiscoveryFailed,
} from '@suite-native/accounts';
import { ErrorMessage, ScreenFooterGradient, VStack } from '@suite-native/atoms';
import {
    type NativeDeviceRootState,
    selectHasFirmwareAuthenticityCheckHardFailedByDeviceKey,
} from '@suite-native/device';
import { Translation } from '@suite-native/intl';
import { type CloseActionType, Screen } from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { ReceiveAddressActions } from './ReceiveAddressActions';
import { ReceiveAddressCard } from './ReceiveAddressCard';
import { ReceiveAddressInteractionsProvider } from './ReceiveAddressInteractionsProvider';
import { ReceiveAddressLoader } from './ReceiveAddressLoader';
import { ReceiveDestinationTagInfo } from './ReceiveDestinationTagInfo';
import { ReceiveFreshAddressHeader } from './ReceiveFreshAddressHeader';
import { setCurrentFreshAddressForFlowEntryThunk } from '../receiveThunks';
import { ReceiveBlockedDeviceCompromisedScreen } from '../screens/ReceiveBlockedDeviceCompromisedScreen';
import { type ReceiveAddressListRootState } from '../selectors';

type ReceiveAddressContentProps = {
    deviceKey: DeviceKey | undefined;
    accountKey: AccountKey;
    tokenContract?: TokenAddress;
    closeActionType: CloseActionType;
};

export const ReceiveAddressContent = ({
    deviceKey,
    accountKey,
    tokenContract,
    closeActionType,
}: ReceiveAddressContentProps) => {
    const { dispatch } = useServices(injectDispatch);
    const [initializedAccountKey, setInitializedAccountKey] = useState<AccountKey | null>(null);

    const currentFreshAddress = useSelector((state: ReceiveAddressListRootState) =>
        selectCurrentFreshAddress(state, accountKey),
    );
    const isDiscoveryFailed = useSelector((state: NativeAccountsRootState) =>
        selectIsAccountDiscoveryFailed(state, accountKey),
    );

    useFocusEffect(
        useCallback(() => {
            if (initializedAccountKey === accountKey) {
                return;
            }

            dispatch(setCurrentFreshAddressForFlowEntryThunk({ accountKey }));
            setInitializedAccountKey(accountKey);
        }, [accountKey, dispatch, initializedAccountKey]),
    );

    const hasFirmwareAuthenticityCheckHardFailed = useSelector((state: NativeDeviceRootState) =>
        selectHasFirmwareAuthenticityCheckHardFailedByDeviceKey(state, deviceKey),
    );
    // The device of the account verifies its address, whichever device is selected.
    const isPortfolioTrackerDevice = useSelector((state: AccountsRootState & DeviceRootState) =>
        selectIsPortfolioTrackerDevice(state, selectDeviceKeyByAccountKey(state, accountKey)),
    );
    const hasInitializedCurrentFreshAddress = initializedAccountKey === accountKey;

    if (hasFirmwareAuthenticityCheckHardFailed) {
        return <ReceiveBlockedDeviceCompromisedScreen />;
    }

    if (!hasInitializedCurrentFreshAddress) {
        return (
            <ReceiveAddressLoader tokenContract={tokenContract} closeActionType={closeActionType} />
        );
    }

    if (!currentFreshAddress) {
        return <ErrorMessage errorMessage={<Translation id="generic.unknownError" />} />;
    }

    return (
        <ReceiveAddressInteractionsProvider
            accountKey={accountKey}
            address={currentFreshAddress.address}
            addressPath={currentFreshAddress.path}
            isDeviceVerificationEnabled={!isPortfolioTrackerDevice}
        >
            <Screen
                header={
                    <ReceiveFreshAddressHeader
                        accountKey={accountKey}
                        tokenContract={tokenContract}
                        closeActionType={closeActionType}
                    />
                }
                footer={
                    <>
                        <ScreenFooterGradient />
                        <VStack paddingTop="sp8" paddingBottom="sp16">
                            <ReceiveAddressActions
                                address={currentFreshAddress.address}
                                isDeviceVerificationEnabled={!isPortfolioTrackerDevice}
                                isDisabled={isDiscoveryFailed}
                            />
                        </VStack>
                    </>
                }
                footerHorizontalPadding="sp16"
                noBottomPadding
            >
                <VStack marginBottom="sp16" spacing="sp16" flex={1}>
                    {isDiscoveryFailed ? (
                        <AccountDiscoveryFailedBanner
                            deviceKey={deviceKey}
                            accountKey={accountKey}
                        />
                    ) : (
                        <>
                            <ReceiveAddressCard
                                deviceKey={deviceKey}
                                accountKey={accountKey}
                                address={currentFreshAddress.address}
                                tokenContract={tokenContract}
                            />
                            <ReceiveDestinationTagInfo
                                accountKey={accountKey}
                                tokenContract={tokenContract}
                            />
                        </>
                    )}
                </VStack>
            </Screen>
        </ReceiveAddressInteractionsProvider>
    );
};
