import { useSelector } from 'react-redux';

import { events, injectDesktopAnalytics } from '@suite/analytics';
import { AssetSymbol } from '@suite/assets';
import { Translation } from '@suite/intl';
import { selectShouldAnimateLoadingSkeleton } from '@suite/ui-animations';
import { type DeviceRootState } from '@suite-common/device';
import { toTokenAddress } from '@suite-common/tokens';
import {
    type TradingRootState,
    cryptoIdToNetworkSymbolAndContractAddress,
    selectTradingComposedTransactionInfo,
    selectTradingDisplayComposedFee,
    selectTradingProviderCompanyName,
    selectTradingSellActiveTrade,
    selectTradingSellFormStep,
    selectTradingSellIsLoading,
    selectTradingSellProviders,
    selectTradingSellQuotesRequest,
    selectTradingSellSelectedQuote,
    sellUtils,
} from '@suite-common/trading';
import { type DiscoveryRootState, selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { Card, Column, H2, Skeleton, Text } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { ArrowSquareOutIcon } from '@trezor/icons';
import { useAsyncClickHandler } from '@trezor/react-utils';

import { useTradingSellBankAccountSelection } from '#src/hooks/wallet/trading/useTradingSellBankAccountSelection';
import { useTradingSellConfirmFees } from '#src/hooks/wallet/trading/useTradingSellConfirmFees';
import { useTradingSellTradeActions } from '#src/hooks/wallet/trading/useTradingSellTradeActions';
import { useTradingWatchTrade } from '#src/hooks/wallet/trading/useTradingWatchTrade';
import { useDeviceReadyGuardWithToast } from '#src/hooks/wallet/useDeviceReadyGuardWithToast';
import { type TradingGetCryptoQuoteAmountProps } from '#src/types/trading/trading';
import { type TradingOfferSellProps } from '#src/types/trading/tradingForm';
import { TradingFormOfferConfirmButton } from '#src/views/wallet/trading/common/TradingForm/TradingFormOffer/components/TradingFormOfferConfirmButton';
import { TradingKYCWarning } from '#src/views/wallet/trading/common/TradingKYCWarning';
import { TradingSelectedOfferInfo } from '#src/views/wallet/trading/common/TradingSelectedOffer/TradingSelectedOfferInfo';

import { TradingOfferSellSendButton } from './TradingOfferSellSendButton';
import { TradingOfferSellWaitingForProvider } from './TradingOfferSellWaitingForProvider';
import { TradingSellBankAccountInfoItem } from './TradingSellBankAccountInfoItem';
import { TradingComposedNetworkFeeInfoItem } from '../TradingInfo/TradingComposedNetworkFeeInfoItem';
import { getTradingNetworkFeeEdit } from '../TradingInfo/getTradingNetworkFeeEdit';

const SELL_PROVIDER_CONFIRMATION_POLLING_INTERVAL_SECONDS = 10;

export const TradingOfferSell = ({
    deviceKey,
    requestTrade,
    isRequestDisabled,
}: TradingOfferSellProps) => {
    const { analytics } = useServices(injectDesktopAnalytics);
    const { handleClick: handleRequestClick, disabled: isRequesting } = useAsyncClickHandler();
    const { handleClick: handleSendClick, disabled: isSending } = useAsyncClickHandler();
    const { account, confirmTrade, addBankAccount, sendTransaction } =
        useTradingSellTradeActions(deviceKey);
    const ensureDeviceReady = useDeviceReadyGuardWithToast(account?.deviceState);
    const formStep = useSelector(selectTradingSellFormStep);
    const selectedQuote = useSelector(selectTradingSellSelectedQuote);
    const trade = useSelector(selectTradingSellActiveTrade);
    const providers = useSelector(selectTradingSellProviders);
    const quotesRequest = useSelector(selectTradingSellQuotesRequest);
    const isLoading = useSelector(selectTradingSellIsLoading);
    const isDiscoveryRunning = useSelector((state: DiscoveryRootState & DeviceRootState) =>
        selectHasRunningDiscovery(state, deviceKey),
    );
    const shouldAnimateSkeleton = useSelector(selectShouldAnimateLoadingSkeleton);
    const { composed } = useSelector(selectTradingComposedTransactionInfo);
    const networkFee = useSelector((state: TradingRootState) =>
        selectTradingDisplayComposedFee(state, undefined),
    );
    const { feeInfo, composeFormState, applySelectedFee, assumeNewAccount } =
        useTradingSellConfirmFees(account, deviceKey);

    useTradingWatchTrade({
        account,
        trade,
        refreshIntervalSeconds: SELL_PROVIDER_CONFIRMATION_POLLING_INTERVAL_SECONDS,
    });

    const selectedTrade = trade?.data ?? selectedQuote;
    const providerName = useSelector((state: TradingRootState) =>
        selectTradingProviderCompanyName(state, selectedTrade?.exchange, 'sell'),
    );
    const { selectedBankAccount, selectBankAccount } = useTradingSellBankAccountSelection(
        selectedTrade?.bankAccounts,
        trade?.data.bankAccount,
    );

    if (!selectedTrade || !account) {
        return null;
    }

    const isPreviewStep = formStep === 'PREVIEW';
    const isBankAccountStep = formStep === 'BANK_ACCOUNT';
    const isSendStep = formStep === 'SEND_TRANSACTION';
    const isPartnerReadyToReceive = sellUtils.isReadyToSendCrypto(selectedTrade);
    const isProviderLoaded = !!selectedTrade.exchange && !!providers?.[selectedTrade.exchange];
    const isSendDisabled = isLoading || !isProviderLoaded || isDiscoveryRunning || isSending;

    const { networkSymbol, contractAddress } = cryptoIdToNetworkSymbolAndContractAddress(
        selectedTrade.cryptoCurrency,
    );
    const translationValues = {
        providerName: providerName ?? '',
        displaySymbol: networkSymbol ? (
            <AssetSymbol
                networkSymbol={networkSymbol}
                contractAddress={contractAddress ? toTokenAddress(contractAddress) : undefined}
            />
        ) : null,
    };

    const quoteAmounts: TradingGetCryptoQuoteAmountProps = {
        amountInCrypto: quotesRequest?.amountInCrypto,
        sendAmount: selectedTrade.fiatStringAmount ?? '',
        sendCurrency: selectedTrade.fiatCurrency,
        receiveAmount: selectedTrade.cryptoStringAmount ?? '',
        receiveCurrency: selectedTrade.cryptoCurrency,
    };

    const networkFeeEdit = getTradingNetworkFeeEdit({
        account,
        feeInfo,
        composeFormState,
        assumeNewAccount,
        onConfirm: applySelectedFee,
        isTokenTransfer: !!composed?.token,
    });

    const onConfirmAndSendClick = async () => {
        const result = await sendTransaction();

        analytics.report({
            type: events.tradeSellEvent.name,
            payload: {
                action: result ? 'continue' : 'cancel',
                step: 'confirm-and-send-transaction',
            },
        });
    };

    const onConfirmBankAccountClick = async () => {
        if (!selectedBankAccount) {
            return;
        }

        const confirmedTrade = await confirmTrade(selectedBankAccount);

        if (confirmedTrade && sellUtils.isReadyToSendCrypto(confirmedTrade)) {
            await onConfirmAndSendClick();
        }
    };

    const sendWithDevice = (send: () => Promise<void>) =>
        handleSendClick(async () => {
            if (await ensureDeviceReady()) {
                await send();
            }
        });

    return (
        <Column width="100%" alignItems="center">
            <Card width="100%" maxWidth="440px" data-testid="@trading/selected-offer">
                <Column gap={20}>
                    {isProviderLoaded ? (
                        <Column gap={4} alignItems="start">
                            <H2 typographyStyle="headline-sm">
                                <Translation
                                    id={
                                        isPreviewStep
                                            ? 'TR_TRADING_SELL_CONFIRM_TITLE'
                                            : 'TR_TRADING_SELL_SEND_TITLE'
                                    }
                                    values={translationValues}
                                />
                            </H2>
                            <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                                <Translation
                                    id={
                                        isPreviewStep
                                            ? 'TR_TRADING_SELL_CONFIRM_DESCRIPTION'
                                            : 'TR_TRADING_SELL_SEND_DESCRIPTION'
                                    }
                                    values={translationValues}
                                />
                            </Text>
                        </Column>
                    ) : (
                        <Column gap={8} alignItems="start">
                            <Skeleton width="80%" height={28} animate={shouldAnimateSkeleton} />
                            <Skeleton width="100%" height={20} animate={shouldAnimateSkeleton} />
                        </Column>
                    )}

                    <TradingSelectedOfferInfo
                        type="sell"
                        selectedQuote={selectedTrade}
                        providers={providers}
                        quoteAmounts={quoteAmounts}
                        paymentMethod={selectedTrade.paymentMethod}
                        paymentMethodName={selectedTrade.paymentMethodName}
                        selectedAccount={account}
                        networkFee={
                            <TradingComposedNetworkFeeInfoItem
                                account={account}
                                fee={networkFee}
                                edit={networkFeeEdit}
                            />
                        }
                        bankAccount={
                            selectedBankAccount && !isPreviewStep ? (
                                <TradingSellBankAccountInfoItem
                                    bankAccount={selectedBankAccount}
                                    edit={
                                        isBankAccountStep
                                            ? {
                                                  bankAccounts: selectedTrade.bankAccounts ?? [],
                                                  onSelect: selectBankAccount,
                                                  onAdd: addBankAccount,
                                              }
                                            : undefined
                                    }
                                />
                            ) : undefined
                        }
                    />

                    {isPreviewStep && (
                        <Column gap={12}>
                            <TradingFormOfferConfirmButton
                                translationId="TR_TRADING_SELL_VIA"
                                translationValues={{ providerName: translationValues.providerName }}
                                iconRight={ArrowSquareOutIcon}
                                testId="@trading/offer/sell-button"
                                isDisabled={isRequestDisabled || isRequesting}
                                isLoading={isRequesting}
                                onClick={() => handleRequestClick(requestTrade)}
                            />

                            <TradingKYCWarning />
                        </Column>
                    )}

                    {isBankAccountStep && (
                        <TradingOfferSellSendButton
                            isLoading={isLoading || isSending || !isProviderLoaded}
                            isDisabled={isSendDisabled || !selectedBankAccount}
                            onClick={() => sendWithDevice(onConfirmBankAccountClick)}
                        />
                    )}

                    {isSendStep && !isPartnerReadyToReceive && isProviderLoaded && (
                        <TradingOfferSellWaitingForProvider
                            providerName={translationValues.providerName}
                            displaySymbol={translationValues.displaySymbol}
                        />
                    )}

                    {isSendStep && isPartnerReadyToReceive && (
                        <TradingOfferSellSendButton
                            isLoading={isLoading || isSending || !isProviderLoaded}
                            isDisabled={isSendDisabled}
                            onClick={() => sendWithDevice(onConfirmAndSendClick)}
                        />
                    )}
                </Column>
            </Card>
        </Column>
    );
};
