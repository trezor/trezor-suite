import { useMemo } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import { useSelector } from 'react-redux';

import { useBitcoinAmountUnit } from '@suite/amount';
import { useIsFeeRefetchDisabled } from '@suite/fees';
import { Translation } from '@suite/intl';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { useFormatters } from '@suite-common/formatters';
import { type TokenAddress } from '@suite-common/tokens';
import {
    TRADING_FORM_OUTPUT_AMOUNT,
    TRADING_FORM_OUTPUT_FIAT,
    TRADING_FORM_RECEIVE_CRYPTO_CURRENCY_SELECT,
    TRADING_FORM_SEND_CRYPTO_CURRENCY_SELECT,
    TRADING_SECTION_CATALOGS,
    type TradingExchangeFormProps,
    type TradingExchangeType,
    type TradingFormAccountRootState,
    selectTradingExchangeBuyCryptoIds,
    selectTradingExchangeSellCryptoIds,
    selectTradingSendAccount,
    useTradingCatalogStatus,
} from '@suite-common/trading';
import { useFetchFees } from '@suite-common/wallet-core';
import { Box, Column, Row, Skeleton, Text, Tooltip } from '@trezor/components';

import { useSelectedTradingAsset } from '#src/hooks/wallet/trading/form/common/useSelectedTradingAsset';
import { useTradingAssetDecimals } from '#src/hooks/wallet/trading/form/common/useTradingAssetDecimals';
import { useTradingFormContext } from '#src/hooks/wallet/trading/form/useTradingCommonForm';
import { TradingFormInputBaseCurrencyAmount } from '#src/views/wallet/trading/common/TradingForm/TradingFormInput/TradingFormInputFiatCrypto/TradingFormInputBaseCurrencyAmount';
import { TradingFormInputCryptoAmount } from '#src/views/wallet/trading/common/TradingForm/TradingFormInput/TradingFormInputFiatCrypto/TradingFormInputCryptoAmount';
import { useTradingQuoteAmounts } from '#src/views/wallet/trading/common/hooks/useTradingQuoteAmounts';
import { useTradingSelectedQuote } from '#src/views/wallet/trading/common/hooks/useTradingSelectedQuote';

import { TradingBaseCurrencyAmountText } from './TradingBaseCurrencyAmountText';
import { TradingExchangeAllowanceDebug } from './TradingExchangeAllowanceDebug';
import { TradingExchangeAssetsSwitchButton } from './TradingExchangeAssetsSwitchButton/TradingExchangeAssetsSwitchButton';
import { TradingFormCard } from './TradingFormCard';
import { TradingFormSection } from './TradingFormSection';
import { TradingSelectedOfferProvider } from '../TradingSelectedOffer/TradingSelectedOfferProvider';
import { AssetPickerInputBalance } from './TradingFormInput/TradingFormInputAssetPicker/AssetPickerInput/AssetPickerInputBalance';
import { TradingFormInputBuyAsset } from './TradingFormInput/TradingFormInputBuyAsset/TradingFormInputBuyAsset';
import { TradingFormInputSellAsset } from './TradingFormInput/TradingFormInputSellAsset/TradingFormInputSellAsset';
import { TradingFractionButtons } from './TradingFractionButtons';
import { TradingNetworkReserveBanner } from './TradingNetworkReserveBanner';
import {
    TRADING_AMOUNT_HEIGHT,
    TRADING_AMOUNT_PLACEHOLDER,
    TRADING_AMOUNT_SKELETON_WIDTH,
    TRADING_BASE_CURRENCY_SKELETON_WIDTH,
    getTradingAmountInputStyle,
} from './tradingFormInputsUtils';
import { useTradingAmountLimitFill } from './useTradingAmountLimitFill';
import { useTradingExchangeAssetSelect } from './useTradingExchangeAssetSelect';
import { TradingReceiveAddress } from '../TradingSelectedOffer/TradingReceiveAddress/TradingReceiveAddress';

export const TradingExchangeFormInputs = () => {
    const context = useTradingFormContext<TradingExchangeType>();

    const { isLoading } = useTradingCatalogStatus(TRADING_SECTION_CATALOGS[context.type]);

    const {
        type,
        form: { helpers, state },
        shouldSendInSats,
        showReserveBanner,
        setAmountLimits,
        isScheduledQuotesRefresh,
    } = context;
    const asset = useSelectedTradingAsset(type);
    const { CryptoAmountFormatter } = useFormatters();
    const account = useSelector((state: TradingFormAccountRootState) =>
        selectTradingSendAccount(state, type, selectSelectedDeviceKey(state)),
    );

    const isRefetchDisabled = useIsFeeRefetchDisabled();
    useFetchFees({ networkSymbol: account?.symbol, isRefetchDisabled });

    const methods = useFormContext<TradingExchangeFormProps>();
    const {
        control,
        formState: { errors },
    } = methods;

    const [sendCryptoSelect, receiveCryptoSelect, outputs] = useWatch({
        control,
        name: [
            TRADING_FORM_SEND_CRYPTO_CURRENCY_SELECT,
            TRADING_FORM_RECEIVE_CRYPTO_CURRENCY_SELECT,
            'outputs',
        ],
    });

    const output = outputs[0];
    const tokenAddress = (output?.token ?? undefined) as TokenAddress | undefined;

    const { getAssetDecimals } = useTradingAssetDecimals();
    const sendAssetDecimals = useMemo(
        () =>
            getAssetDecimals({
                accountKey: sendCryptoSelect?.accountKey,
                cryptoId: sendCryptoSelect?.id,
            }),
        [getAssetDecimals, sendCryptoSelect?.accountKey, sendCryptoSelect?.id],
    );
    const quoteFromFormValues = useTradingSelectedQuote(type);
    const quoteAmounts = useTradingQuoteAmounts(quoteFromFormValues, type);
    const receiveAmount =
        state.isFormInvalid || isScheduledQuotesRefresh ? undefined : quoteAmounts?.receiveAmount;
    const { isBtcSatsAmountUnit: shouldReceiveInSats } = useBitcoinAmountUnit(
        receiveCryptoSelect?.networkSymbol,
    );
    const receiveAmountStyle = getTradingAmountInputStyle(
        receiveAmount && receiveCryptoSelect
            ? CryptoAmountFormatter.format(receiveAmount, {
                  symbol: receiveCryptoSelect.networkSymbol,
                  withSymbol: false,
                  smallestUnitsOverride: shouldReceiveInSats,
              })
            : TRADING_AMOUNT_PLACEHOLDER,
    );

    const { handleSellAssetSelect, handleReceiveAssetSelect, handleAssetsSwitch } =
        useTradingExchangeAssetSelect({
            methods,
            onCryptoCurrencyChange: helpers.onCryptoCurrencyChange,
            setAmountLimits,
        });

    const exchangeBuySupportedCryptoIds = useSelector(selectTradingExchangeBuyCryptoIds);
    const exchangeSellSupportedCryptoIds = useSelector(selectTradingExchangeSellCryptoIds);

    const sendAmountError = errors.outputs?.[0]?.amount;
    const fillSendAmountLimit = useTradingAmountLimitFill({
        errorType: sendAmountError?.type,
        cryptoInputName: TRADING_FORM_OUTPUT_AMOUNT,
        fiatInputName: TRADING_FORM_OUTPUT_FIAT,
        isInSats: shouldSendInSats,
        cryptoDecimals: sendAssetDecimals,
    });

    return (
        <Column gap={20}>
            <TradingFormCard>
                <TradingFormSection
                    title={<Translation id="TR_TRADING_YOU_PAY" />}
                    errorMessage={sendAmountError?.message}
                    onErrorClick={fillSendAmountLimit}
                    data-testid="@trading/form/you-pay"
                >
                    <Row gap={12} alignItems="center">
                        <TradingFormInputCryptoAmount
                            cryptoInputName={TRADING_FORM_OUTPUT_AMOUNT}
                            fiatInputName={TRADING_FORM_OUTPUT_FIAT}
                            cryptoSelectName={TRADING_FORM_SEND_CRYPTO_CURRENCY_SELECT}
                            isInSats={shouldSendInSats}
                        />
                        <TradingFormInputSellAsset
                            inputName={TRADING_FORM_SEND_CRYPTO_CURRENCY_SELECT}
                            inputLabel="TR_FROM"
                            includedCryptoIds={exchangeSellSupportedCryptoIds}
                            inputPlaceholder="TR_SELECT_TOKEN"
                            onAssetSelect={handleSellAssetSelect}
                        />
                    </Row>
                    <Row gap={8} justifyContent="space-between" alignItems="center" minHeight={20}>
                        <TradingFormInputBaseCurrencyAmount
                            cryptoInputName={TRADING_FORM_OUTPUT_AMOUNT}
                            fiatInputName={TRADING_FORM_OUTPUT_FIAT}
                            symbol={sendCryptoSelect ? asset?.symbol : undefined}
                            tokenAddress={tokenAddress}
                            isInSats={shouldSendInSats}
                            decimals={sendAssetDecimals}
                        />
                        <Row gap={12} alignItems="center">
                            {!!sendCryptoSelect && <TradingFractionButtons />}
                            <AssetPickerInputBalance
                                name={TRADING_FORM_SEND_CRYPTO_CURRENCY_SELECT}
                            />
                        </Row>
                    </Row>
                    {showReserveBanner && !!sendCryptoSelect && asset && (
                        <TradingNetworkReserveBanner
                            symbol={asset.symbol}
                            contractAddress={tokenAddress}
                        />
                    )}
                </TradingFormSection>

                <Box>
                    <TradingExchangeAssetsSwitchButton
                        receiveAmount={receiveAmount}
                        onSwitch={handleAssetsSwitch}
                    />
                    <TradingFormSection
                        title={<Translation id="TR_TRADING_YOU_GET" />}
                        data-testid="@trading/form/you-get"
                    >
                        <Row gap={12} justifyContent="space-between" alignItems="flex-start">
                            <Tooltip
                                content={
                                    <Translation id="TR_TRADING_SWAP_RECEIVE_AMOUNT_TOOLTIP" />
                                }
                                placement="bottom-start"
                                tooltipMaxWidth={218}
                                flex="1"
                                minWidth={0}
                                cursor="default"
                            >
                                <Column
                                    gap={4}
                                    flex="1"
                                    minWidth={0}
                                    alignItems="flex-start"
                                    data-testid="@trading/form/receive-amount-zone"
                                >
                                    {state.isFormLoading ? (
                                        <Skeleton
                                            animate
                                            width={TRADING_AMOUNT_SKELETON_WIDTH}
                                            height={TRADING_AMOUNT_HEIGHT}
                                        />
                                    ) : (
                                        <Text
                                            intent="neutral"
                                            priority={receiveAmount ? 'primary' : 'secondary'}
                                            data-testid="@trading/form/receive-amount"
                                        >
                                            <span style={receiveAmountStyle}>
                                                {receiveAmount && receiveCryptoSelect ? (
                                                    <CryptoAmountFormatter
                                                        value={receiveAmount}
                                                        symbol={receiveCryptoSelect.networkSymbol}
                                                        withSymbol={false}
                                                        smallestUnitsOverride={shouldReceiveInSats}
                                                    />
                                                ) : (
                                                    TRADING_AMOUNT_PLACEHOLDER
                                                )}
                                            </span>
                                        </Text>
                                    )}
                                    <Box minHeight={20}>
                                        {state.isFormLoading && (
                                            <Skeleton
                                                animate
                                                width={TRADING_BASE_CURRENCY_SKELETON_WIDTH}
                                            />
                                        )}
                                        {!state.isFormLoading && !!receiveCryptoSelect && (
                                            <TradingBaseCurrencyAmountText
                                                amount={receiveAmount}
                                                symbol={receiveCryptoSelect.networkSymbol}
                                                tokenAddress={
                                                    (receiveCryptoSelect.contractAddress as TokenAddress) ??
                                                    undefined
                                                }
                                            />
                                        )}
                                    </Box>
                                </Column>
                            </Tooltip>
                            <TradingFormInputBuyAsset
                                inputPlaceholder="TR_SELECT_TOKEN"
                                inputLabel="TR_TO"
                                inputName={TRADING_FORM_RECEIVE_CRYPTO_CURRENCY_SELECT}
                                includedCryptoIds={exchangeBuySupportedCryptoIds}
                                onAssetSelect={handleReceiveAssetSelect}
                            />
                        </Row>
                    </TradingFormSection>
                </Box>
            </TradingFormCard>

            {receiveCryptoSelect && (
                <TradingFormCard>
                    {!isLoading && <TradingReceiveAddress />}
                    <TradingSelectedOfferProvider />
                    <TradingExchangeAllowanceDebug />
                </TradingFormCard>
            )}
        </Column>
    );
};
