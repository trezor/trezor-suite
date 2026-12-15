import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { selectSelectedDeviceKey } from '@suite-common/device';
import {
    TradingTokenMetadataProvider,
    parseCryptoId,
    selectTradingExchangeFormValues,
    selectTradingExchangeProviders,
} from '@suite-common/trading';
import { Column } from '@trezor/components';
import { FlowStep, FlowStepList } from '@trezor/product-components';
import {
    ALLOWANCE_STEP_TEXT_ID,
    ApprovalRequiredBadge,
    TradingExchangeApprovalStepCard,
    getTradingExchangeCryptoInfo,
    useTradingExchangeApprovalFlow,
    useTradingPageHeader,
} from '@trezor/suite';

export const TradingExchangeApprovalPage = () => {
    useTradingPageHeader();
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const { account, quote, steps, spender, pendingApprovalTxid, currentAllowance, isFlowMissing } =
        useTradingExchangeApprovalFlow(selectedDeviceKey);
    const formValues = useSelector(selectTradingExchangeFormValues);
    const exchangeProviders = useSelector(selectTradingExchangeProviders);

    if (isFlowMissing || !account || !quote?.send) {
        return null;
    }

    const sendCryptoId = quote.send;
    const { contractAddress: tokenContractAddress } = parseCryptoId(sendCryptoId);

    const getCryptoInfo = () =>
        getTradingExchangeCryptoInfo({
            values: formValues ?? {},
            quoteExchange: quote.exchange,
            exchangeProviders,
        });

    return (
        <TradingTokenMetadataProvider>
            <Column width="100%" maxWidth="440px" alignSelf="center">
                <FlowStepList data-testid="@approval-steps">
                    {steps.map(({ type, status }, index) => {
                        const label = (
                            <Translation
                                id="TR_STEP_OF_TOTAL"
                                values={{ index: index + 1, total: steps.length }}
                            />
                        );

                        if (type === 'swap' || status === 'done' || status === 'upcoming') {
                            return (
                                <FlowStep
                                    key={type}
                                    state={status === 'done' ? 'done' : 'upcoming'}
                                    label={label}
                                    title={
                                        <Translation
                                            id={
                                                type === 'swap'
                                                    ? 'TR_TRADING_SWAP'
                                                    : ALLOWANCE_STEP_TEXT_ID[type].done
                                            }
                                        />
                                    }
                                    addon={
                                        type === 'swap' && (
                                            <ApprovalRequiredBadge cryptoId={sendCryptoId} />
                                        )
                                    }
                                    data-testid={`@approval-step/${type}`}
                                />
                            );
                        }

                        if (!tokenContractAddress || !spender) {
                            return null;
                        }

                        return (
                            <TradingExchangeApprovalStepCard
                                key={type}
                                variant={type}
                                state={status}
                                step={index + 1}
                                totalSteps={steps.length}
                                account={account}
                                quote={quote}
                                pendingApprovalTxid={pendingApprovalTxid}
                                tokenContractAddress={tokenContractAddress}
                                spender={spender}
                                currentAllowance={currentAllowance.amount}
                                getCryptoInfo={getCryptoInfo}
                            />
                        );
                    })}
                </FlowStepList>
            </Column>
        </TradingTokenMetadataProvider>
    );
};
