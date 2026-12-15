import { useSelector } from 'react-redux';

import { selectSelectedDeviceKey } from '@suite-common/device';
import {
    type TradingRootStateWithDeviceAndAccounts,
    selectDeviceHasTradingTrades,
} from '@suite-common/trading';
import {
    TradingContainer,
    TradingTransactionsEmptyState,
    TradingTransactionsList,
} from '@trezor/suite';

export const TradingTransactionsPage = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const hasTrades = useSelector((state: TradingRootStateWithDeviceAndAccounts) =>
        selectDeviceHasTradingTrades(state, selectedDeviceKey),
    );

    return (
        <TradingContainer>
            {hasTrades ? (
                <TradingTransactionsList deviceKey={selectedDeviceKey} />
            ) : (
                <TradingTransactionsEmptyState />
            )}
        </TradingContainer>
    );
};
