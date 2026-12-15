import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { type DeviceKey } from '@suite-common/suite-types';
import {
    type TradingRootStateWithDeviceAndAccounts,
    selectDeviceHasTradingTrades,
} from '@suite-common/trading';
import { Button, Tooltip } from '@trezor/components';
import { DownloadSimpleIcon } from '@trezor/icons';

import { useTradingHistoryExport } from './useTradingHistoryExport';

type TradingTransactionsExportButtonProps = {
    deviceKey: DeviceKey | undefined;
};

export const TradingTransactionsExportButton = ({
    deviceKey,
}: TradingTransactionsExportButtonProps) => {
    const hasTrades = useSelector((state: TradingRootStateWithDeviceAndAccounts) =>
        selectDeviceHasTradingTrades(state, deviceKey),
    );

    const { mutate: exportTradeHistory, isPending: isExporting } =
        useTradingHistoryExport(deviceKey);

    if (!hasTrades) {
        return null;
    }

    return (
        <Tooltip content={<Translation id="TR_TRADING_TRADE_HISTORY_EXPORT_TOOLTIP" />}>
            <Button
                intent="neutral"
                priority="secondary"
                iconLeft={DownloadSimpleIcon}
                isLoading={isExporting}
                onClick={() => exportTradeHistory()}
                data-testid="@trading/transactions/export-button"
            >
                <Translation id="TR_TRADING_TRADE_HISTORY_EXPORT_BUTTON" />
            </Button>
        </Tooltip>
    );
};
