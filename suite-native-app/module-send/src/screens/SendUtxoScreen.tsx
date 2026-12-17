import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import { type AccountsRootState, selectAccountByKey } from '@suite-common/wallet-core';
import {
    type SendStackParamList,
    type SendStackRoutes,
    type StackProps,
} from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { injectGetCoinControlPicker } from '@trezor/network-module-suite-native-types';

import { useUtxoSelection } from '../hooks/useUtxoSelection';

export const SendUtxoScreen = ({
    route: { params },
}: StackProps<SendStackParamList, SendStackRoutes.SendUtxo>) => {
    const { accountKey, amount } = params;
    const { getCoinControlPicker } = useServices(injectGetCoinControlPicker);
    const navigation = useNavigation();
    const { selectedUtxos, setSelectedUtxos } = useUtxoSelection(accountKey);
    const account = useSelector((state: AccountsRootState) =>
        selectAccountByKey(state, accountKey),
    );

    if (account === null) return null;

    const CoinControlPicker = getCoinControlPicker(account.symbol);

    if (CoinControlPicker === null) return null;

    return (
        <CoinControlPicker
            networkSymbol={account.symbol}
            accountKey={account.key}
            deviceStaticSessionId={account.deviceState}
            utxos={account.utxo ?? []}
            selectedUtxos={selectedUtxos}
            amount={amount}
            onSubmit={utxos => {
                setSelectedUtxos(utxos);
                navigation.goBack();
            }}
            onClear={() => {
                setSelectedUtxos([]);
                navigation.goBack();
            }}
        />
    );
};
