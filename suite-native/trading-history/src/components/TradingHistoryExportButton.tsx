import { useSelector } from 'react-redux';

import { selectDeviceHasTradingTrades } from '@suite-common/trading';
import { IconButton } from '@suite-native/atoms';
import { useTranslate } from '@suite-native/intl';

import { useTradingHistoryExport } from '../hooks/useTradingHistoryExport';

export const TradingHistoryExportButton = () => {
    const { translate } = useTranslate();
    const hasTrades = useSelector(selectDeviceHasTradingTrades);
    const { isExporting, handleExport } = useTradingHistoryExport();

    if (!hasTrades) {
        return null;
    }

    return (
        <IconButton
            iconName="downloadSimple"
            intent="neutral"
            priority="secondary"
            size="medium"
            isLoading={isExporting}
            onPress={handleExport}
            accessibilityLabel={translate('moduleTrading.tradeHistory.export.button')}
            testID="@trading/history/export-button"
        />
    );
};
