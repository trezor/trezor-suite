import { Translation } from '@suite/intl';
import { selectSelectedDeviceKey } from '@suite-common/device';
import {
    TradingTokenMetadataProvider,
    selectTradingExchangeApprovalFlow,
    selectTradingExchangeSelectedQuote,
    selectTradingProviderByNameAndTradeType,
} from '@suite-common/trading';
import { selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { Column } from '@trezor/components';
import { FlowStep, FlowStepList } from '@trezor/product-components';
import {
    DiscoveryWarning,
    TradingFooter,
    TradingOfferExchange,
    useSelector,
    useTradingExchangeConfirm,
    useTradingPageHeader,
} from '@trezor/suite';

export const TradingExchangeConfirmPage = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    useTradingExchangeConfirm();
    const selectedQuote = useSelector(selectTradingExchangeSelectedQuote);
    const provider = useSelector(state =>
        selectTradingProviderByNameAndTradeType(state, selectedQuote?.exchange, 'exchange'),
    );
    const isDiscoveryRunning = useSelector(state =>
        selectHasRunningDiscovery(state, selectedDeviceKey),
    );
    const approvalFlow = useSelector(selectTradingExchangeApprovalFlow);
    const stepLabel = approvalFlow && (
        <Translation
            id="TR_STEP_OF_TOTAL"
            values={{ index: approvalFlow.steps.length, total: approvalFlow.steps.length }}
        />
    );
    useTradingPageHeader();

    return (
        <TradingTokenMetadataProvider>
            {isDiscoveryRunning && (
                <Column margin={{ bottom: 16 }}>
                    <DiscoveryWarning />
                </Column>
            )}
            <Column width="100%" maxWidth="440px" alignSelf="center">
                <FlowStepList data-testid="@approval-steps">
                    {approvalFlow && (
                        <FlowStep
                            state="done"
                            label={null}
                            title={<Translation id="TR_APPROVAL_STEP_DONE_APPROVE" />}
                            data-testid="@approval-step/approve"
                        />
                    )}
                    <TradingOfferExchange deviceKey={selectedDeviceKey} stepLabel={stepLabel} />
                </FlowStepList>
            </Column>
            <TradingFooter provider={provider} />
        </TradingTokenMetadataProvider>
    );
};
