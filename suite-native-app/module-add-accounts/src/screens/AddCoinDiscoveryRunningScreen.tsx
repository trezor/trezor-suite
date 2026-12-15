import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import { type DeviceRootState, selectSelectedDeviceKey } from '@suite-common/device';
import { getNetwork } from '@suite-common/wallet-config';
import {
    type AccountsRootState,
    type DiscoveryRootState,
    changeCoinVisibilityThunk,
    selectDeviceAccountsByNetworkSymbol,
    selectDiscovery,
    selectHasRunningDiscovery,
} from '@suite-common/wallet-core';
import {
    type AddCoinAccountNavigationProps,
    useAddCoinAccount,
} from '@suite-native/add-coin-account';
import { Spinner, type SpinnerLoadingState, Text, VStack } from '@suite-native/atoms';
import { selectDeviceEnabledDiscoveryNetworkSymbols } from '@suite-native/discovery';
import { Translation } from '@suite-native/intl';
import {
    type AddCoinAccountStackParamList,
    AddCoinAccountStackRoutes,
    Screen,
    type StackProps,
} from '@suite-native/navigation';
import { isPassphraseDiscoveryFailure } from '@suite-native/passphrase';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

export const AddCoinDiscoveryRunningScreen = ({
    route,
}: StackProps<AddCoinAccountStackParamList, AddCoinAccountStackRoutes.AddCoinDiscoveryRunning>) => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const { networkSymbol, flowType, earnFlowParams } = route.params;
    const { dispatch } = useServices(injectDispatch);
    const navigation = useNavigation<AddCoinAccountNavigationProps>();
    const accounts = useSelector((state: AccountsRootState & DeviceRootState) =>
        selectDeviceAccountsByNetworkSymbol(state, networkSymbol, selectedDeviceKey),
    );
    const discoveryInfo = useSelector((state: DiscoveryRootState & DeviceRootState) =>
        selectDiscovery(state, selectedDeviceKey),
    );
    const hasPassphraseFailure = isPassphraseDiscoveryFailure(discoveryInfo);
    const hasDiscovery = useSelector((state: DiscoveryRootState & DeviceRootState) =>
        selectHasRunningDiscovery(state, selectedDeviceKey),
    );
    const enabledNetworkSymbols = useSelector(selectDeviceEnabledDiscoveryNetworkSymbols);
    const { navigateToSuccessorScreen, clearNetworkWithTypeToBeAdded } =
        useAddCoinAccount(selectedDeviceKey);
    const [loadingResult, setLoadingResult] = useState<SpinnerLoadingState>('idle');

    const handleFinish = () => {
        if (loadingResult === 'error') {
            navigation.goBack();

            return;
        }

        if (accounts.length === 0 || hasDiscovery) {
            return;
        }

        setLoadingResult('success');

        if (flowType === 'trade') {
            navigation.popToTop();

            return;
        }

        const normalAccounts = accounts.filter(a => a.accountType === 'normal');
        const nonEmptyAccounts = accounts.filter(a => !a.empty);

        if (nonEmptyAccounts.length > 0 && normalAccounts.length > 0) {
            clearNetworkWithTypeToBeAdded();
            navigation.replace(AddCoinAccountStackRoutes.AddCoinDiscoveryFinished, {
                networkSymbol,
                flowType,
                earnFlowParams,
            });

            return;
        }

        const firstAccount = normalAccounts[0];
        if (!firstAccount) return;

        navigateToSuccessorScreen({
            flowType,
            accountKey: firstAccount.key,
            symbol: networkSymbol,
            accountType: firstAccount.accountType,
            accountIndex: firstAccount.index,
            earnFlowParams,
        });
    };

    useEffect(() => {
        const isBlockedByPassphraseError = hasPassphraseFailure && loadingResult === 'error';
        if (
            networkSymbol &&
            !enabledNetworkSymbols.includes(networkSymbol) &&
            accounts.length === 0 &&
            !hasDiscovery &&
            !isBlockedByPassphraseError
        ) {
            dispatch(
                changeCoinVisibilityThunk({
                    symbol: networkSymbol,
                    shouldBeVisible: true,
                    discoveryTrigger: 'add-account',
                }),
            );

            return;
        }

        if (!hasDiscovery && hasPassphraseFailure) {
            setLoadingResult('error');
        }

        if (accounts.length > 0 && !hasDiscovery) {
            setLoadingResult('success');
        }
    }, [
        accounts.length,
        hasDiscovery,
        dispatch,
        enabledNetworkSymbols,
        loadingResult,
        networkSymbol,
        hasPassphraseFailure,
    ]);

    return (
        <Screen>
            <VStack flex={1} justifyContent="center" alignItems="center" spacing="sp32">
                <Spinner loadingState={loadingResult} onComplete={handleFinish} />
                <VStack spacing="sp4">
                    <Text variant="headline-sm" textAlign="center">
                        <Translation
                            id="moduleAddAccounts.coinDiscoveryRunningScreen.title"
                            values={{ coin: getNetwork(networkSymbol).name }}
                        />
                    </Text>
                    <Text variant="body-md" textAlign="center" color="contentSecondary">
                        <Translation id="moduleAddAccounts.coinDiscoveryRunningScreen.subtitle" />
                    </Text>
                </VStack>
            </VStack>
        </Screen>
    );
};
