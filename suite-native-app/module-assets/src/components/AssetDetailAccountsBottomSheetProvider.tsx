import { type PropsWithChildren, createContext, useContext } from 'react';
import { useSelector } from 'react-redux';

import { type RouteProp, useNavigation, useRoute } from '@react-navigation/native';

import { type AssetDetailState, selectWalletAssetAccountKeys } from '@suite-common/assets';
import { type DeviceKey } from '@suite-common/suite-types';
import { type AccountKey } from '@suite-common/wallet-types';
import { events, injectNativeAnalytics } from '@suite-native/analytics';
import { useBottomSheetModal } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import {
    type AssetsStackParamList,
    type AssetsStackRoutes,
    type RootStackParamList,
    RootStackRoutes,
    type StackToStackCompositeNavigationProps,
} from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';

import { AssetDetailAccountsBottomSheet } from './AssetDetailAccountsBottomSheet';

type NavigationProps = StackToStackCompositeNavigationProps<
    AssetsStackParamList,
    AssetsStackRoutes.AssetDetail,
    RootStackParamList
>;

const AssetDetailAccountsModalContext = createContext<(() => void) | null>(null);

type AssetDetailAccountsBottomSheetProviderProps = PropsWithChildren<{
    deviceKey: DeviceKey | undefined;
}>;

export const AssetDetailAccountsBottomSheetProvider = ({
    deviceKey,
    children,
}: AssetDetailAccountsBottomSheetProviderProps) => {
    const { bottomSheetRef, openModal, closeModal } = useBottomSheetModal();
    const navigation = useNavigation<NavigationProps>();
    const { analytics } = useServices(injectNativeAnalytics);
    const { networkSymbol, tokenContract } =
        useRoute<RouteProp<AssetsStackParamList, AssetsStackRoutes.AssetDetail>>().params;
    const accountKeys = useSelector((state: AssetDetailState) =>
        selectWalletAssetAccountKeys(state, networkSymbol, tokenContract, deviceKey),
    );

    const handleAccountPress = (accountKey: AccountKey) => {
        closeModal();

        analytics.report({
            type: events.navigateFlowEvent.name,
            payload: {
                action: 'navigate',
                type: 'account-detail',
                from: 'asset-detail',
                networkSymbol,
            },
        });
        navigation.navigate(RootStackRoutes.AccountOverview, { accountKey });
    };

    return (
        <AssetDetailAccountsModalContext.Provider value={openModal}>
            {children}
            <AssetDetailAccountsBottomSheet
                ref={bottomSheetRef}
                title={<Translation id="moduleAssets.assetDetailScreen.settings.accounts" />}
                accountKeys={accountKeys}
                contractAddress={tokenContract}
                onAccountPress={handleAccountPress}
            />
        </AssetDetailAccountsModalContext.Provider>
    );
};

export const useOpenAssetDetailAccounts = () => {
    const openAccountsModal = useContext(AssetDetailAccountsModalContext);

    if (!openAccountsModal) {
        throw new Error(
            'useOpenAssetDetailAccounts must be used within AssetDetailAccountsBottomSheetProvider',
        );
    }

    return openAccountsModal;
};
