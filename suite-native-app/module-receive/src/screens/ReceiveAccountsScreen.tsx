import { useSelector } from 'react-redux';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { AccountsList } from '@suite-native/accounts';
import {
    type NativeDeviceRootState,
    selectHasFirmwareAuthenticityCheckHardFailedByDeviceKey,
} from '@suite-native/device';
import {
    type ReceiveStackParamList,
    type ReceiveStackRoutes,
    Screen,
    type StackProps,
} from '@suite-native/navigation';

import { ReceiveBlockedDeviceCompromisedScreen } from './ReceiveBlockedDeviceCompromisedScreen';
import { ReceiveAccountsHeader } from '../components/ReceiveAccountsHeader';
import { useReceiveNavigation } from '../hooks/useReceiveNavigation';

export const ReceiveAccountsScreen = ({
    route,
}: StackProps<ReceiveStackParamList, ReceiveStackRoutes.ReceiveAccounts>) => {
    const { asset, closeActionType } = route.params;

    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const { navigateToReceiveAddressScreen } = useReceiveNavigation({
        deviceKey: selectedDeviceKey,
    });

    const hasFirmwareAuthenticityCheckHardFailed = useSelector((state: NativeDeviceRootState) =>
        selectHasFirmwareAuthenticityCheckHardFailedByDeviceKey(state, selectedDeviceKey),
    );

    if (hasFirmwareAuthenticityCheckHardFailed) {
        return <ReceiveBlockedDeviceCompromisedScreen />;
    }

    const tokenContract = asset.isNativeToken ? undefined : asset.contractAddress;

    return (
        <Screen
            header={<ReceiveAccountsHeader asset={asset} closeActionType={closeActionType} />}
            isScrollable={false}
            noHorizontalPadding
            noBottomPadding
            hasBottomInset={false}
        >
            <AccountsList
                deviceKey={selectedDeviceKey}
                onSelectAccount={navigateToReceiveAddressScreen}
                networkFilter={[asset.networkSymbol]}
                tokenContract={tokenContract}
            />
        </Screen>
    );
};
