import {
    type AccountsImportStackParamList,
    AccountsImportStackRoutes,
    Screen,
    type StackProps,
} from '@suite-native/navigation';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { AccountImportScreenHeader } from '../components/AccountImportScreenHeader';
import { SelectableNetworkList } from '../components/SelectableNetworkList';

export const SelectNetworkScreen = ({
    navigation,
}: StackProps<AccountsImportStackParamList, AccountsImportStackRoutes.SelectNetwork>) => {
    const handleSelectNetworkSymbol = (symbol: NetworkSymbol) => {
        navigation.navigate(AccountsImportStackRoutes.XpubScan, {
            networkSymbol: symbol,
        });
    };

    return (
        <Screen header={<AccountImportScreenHeader />}>
            <SelectableNetworkList onSelectItem={handleSelectNetworkSymbol} />
        </Screen>
    );
};
