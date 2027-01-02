import { Translation } from '@suite/intl';
import { SettingsAnchor } from '@suite/router';
import { DownloadSimpleIcon } from '@trezor/icons';
import { SectionItem } from '@trezor/product-components';

import { AnchoredSectionItem } from '#src/components/settings/AnchoredSectionItem';
import { useTradingHistoryExport } from '#src/views/wallet/trading/common/TradingTransactions/useTradingHistoryExport';

export const TradeHistory = () => {
    const { mutate: exportTradeHistory, isPending: isExporting } = useTradingHistoryExport();

    return (
        <AnchoredSectionItem
            anchorId={SettingsAnchor.TradeHistory}
            title={<Translation id="TR_SETTINGS_TRADE_HISTORY" />}
            description={<Translation id="TR_SETTINGS_TRADE_HISTORY_DESCRIPTION" />}
            actions={
                <SectionItem.Button
                    intent="neutral"
                    priority="secondary"
                    iconLeft={DownloadSimpleIcon}
                    isLoading={isExporting}
                    onClick={() => exportTradeHistory()}
                    data-testid="@settings/trade-history-export-button"
                >
                    <Translation id="TR_SETTINGS_TRADE_HISTORY_EXPORT_BUTTON" />
                </SectionItem.Button>
            }
        />
    );
};
