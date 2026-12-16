import { Button, Card, Text, VStack } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';

import { useTradingHistoryExport } from '../hooks/useTradingHistoryExport';

export const TradeHistoryExportCard = () => {
    const { isExporting, handleExport } = useTradingHistoryExport();

    return (
        <Card>
            <VStack spacing="sp16">
                <VStack spacing="sp4">
                    <Text variant="body-md-strong">
                        <Translation id="moduleTrading.tradeHistory.list.title" />
                    </Text>
                    <Text variant="body-sm" color="contentSecondary">
                        <Translation id="moduleTrading.tradeHistory.settings.description" />
                    </Text>
                </VStack>
                <Button
                    intent="neutral"
                    priority="secondary"
                    iconLeft="downloadSimple"
                    isLoading={isExporting}
                    onPress={handleExport}
                    testID="@settings/trade-history/export-button"
                >
                    <Translation id="moduleTrading.tradeHistory.settings.exportButton" />
                </Button>
            </VStack>
        </Card>
    );
};
