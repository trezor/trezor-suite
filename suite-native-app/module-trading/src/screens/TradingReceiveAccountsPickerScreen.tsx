import { useSelector } from 'react-redux';

import { type RouteProp, useRoute } from '@react-navigation/native';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { AccountTypeDecisionBottomSheet, useAddCoinAccount } from '@suite-native/add-coin-account';
import { Translation } from '@suite-native/intl';
import {
    type AddCoinFlowType,
    DynamicScreenHeader,
    Screen,
    type TradingStackParamList,
    type TradingStackRoutes,
} from '@suite-native/navigation';

import { AccountList } from '../components/general/AccountList/AccountList';
import { useReceiveAccountsListData } from '../hooks/general/useReceiveAccountsListData';

export const TradingReceiveAccountsPickerScreen = () => {
    const {
        params: { symbol, tradingType },
    } = useRoute<RouteProp<TradingStackParamList, TradingStackRoutes.ReceiveAccounts>>();
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);

    const {
        onSelectedNetworkItem,
        clearNetworkWithTypeToBeAdded,
        handleAccountTypeConfirmation,
        handleAccountTypeSelection,
        getAccountTypeToBeAddedName,
        bottomSheetRef,
    } = useAddCoinAccount(selectedDeviceKey);

    const data = useReceiveAccountsListData({ symbol, deviceKey: selectedDeviceKey });
    const hasAccounts = data.length > 0;

    const flowType: AddCoinFlowType = 'trade';

    const handleAddAccount = () => onSelectedNetworkItem({ symbol, flowType });

    const handleAccountTypeSelectionTap = () => handleAccountTypeSelection(flowType);

    const handleAddAccountConfirmTap = () => handleAccountTypeConfirmation(flowType);

    return (
        <Screen
            isScrollable={false}
            noBottomPadding={hasAccounts}
            hasBottomInset={!hasAccounts}
            header={
                <DynamicScreenHeader
                    title={
                        hasAccounts ? (
                            <Translation id="moduleTrading.accountScreen.titleStep1" />
                        ) : undefined
                    }
                    closeActionType="back"
                />
            }
        >
            <AccountList
                data={data}
                symbol={symbol}
                onAddAccountTap={handleAddAccount}
                tradingType={tradingType}
            />
            <AccountTypeDecisionBottomSheet
                ref={bottomSheetRef}
                coinName={symbol}
                typeName={getAccountTypeToBeAddedName()}
                onClose={clearNetworkWithTypeToBeAdded}
                onTypeSelectionTap={handleAccountTypeSelectionTap}
                onConfirmTap={handleAddAccountConfirmTap}
            />
        </Screen>
    );
};
