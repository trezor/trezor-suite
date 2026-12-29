import { useState } from 'react';
import { useSelector } from 'react-redux';

import { useQueryClient } from '@suite-common/react-query';
import {
    fetchTradingHistoryCsvCatalogs,
    prepareTradingHistoryCsv,
    selectDeviceTradingTradesOrderedByDate,
} from '@suite-common/trading';
import { useAlert } from '@suite-native/alerts';
import { type ExportTextFileResult } from '@suite-native/helpers';
import { Translation } from '@suite-native/intl';
import { useToast } from '@suite-native/toasts';
import { exhaustive } from '@trezor/type-utils';
import { resolveAfter } from '@trezor/utils';

import { exportTradingHistoryCsv } from '../exportTradingHistoryCsv';
import { useTradingHistoryCsvColumnLabels } from './useTradingHistoryCsvColumnLabels';

export const useTradingHistoryExport = () => {
    const { showToast } = useToast();
    const { showAlert, hideAlert } = useAlert();
    const queryClient = useQueryClient();
    const trades = useSelector(selectDeviceTradingTradesOrderedByDate);
    const [isExporting, setIsExporting] = useState(false);
    const columnLabels = useTradingHistoryCsvColumnLabels();

    const performExport = async () => {
        let result: ExportTextFileResult = { success: false, reason: 'exportFailed' };

        try {
            setIsExporting(true);

            // wait for alert animation to finish before starting the export, 500 ms ought to be enough for anybody.
            await resolveAfter(500);

            const catalogs = await fetchTradingHistoryCsvCatalogs(queryClient, trades);
            const csvContent = prepareTradingHistoryCsv(columnLabels)(trades, catalogs);

            result = await exportTradingHistoryCsv(csvContent);
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
        } catch (error) {
            // do nothing
        } finally {
            setIsExporting(false);
        }

        if (result.success) {
            showToast({
                intent: 'neutral',
                icon: 'check',
                message: (
                    <Translation id="moduleTrading.tradeHistory.export.exportSuccessfulToast" />
                ),
            });

            return;
        }

        switch (result.reason) {
            case 'cancelled':
                // User dismissed the directory picker; nothing to report.
                return;
            case 'exportFailed':
                showToast({
                    intent: 'critical',
                    message: (
                        <Translation id="moduleTrading.tradeHistory.export.exportFailedToast" />
                    ),
                });

                return;
            case 'fileSavingNotSupported':
                showToast({
                    intent: 'critical',
                    message: (
                        <Translation id="moduleTrading.tradeHistory.export.fileSavingNotSupportedToast" />
                    ),
                });

                return;
            default:
                exhaustive(result.reason);
        }
    };

    const handleExport = () => {
        showAlert({
            pictogramVariant: 'success',
            icon: 'downloadSimple',
            title: <Translation id="moduleTrading.tradeHistory.export.button" />,
            primaryButtonTitle: (
                <Translation id="moduleTrading.tradeHistory.export.confirmButton" />
            ),
            onPressPrimaryButton: performExport,
            secondaryButtonTitle: <Translation id="generic.buttons.cancel" />,
            onPressSecondaryButton: hideAlert,
        });
    };

    return { isExporting, handleExport };
};
