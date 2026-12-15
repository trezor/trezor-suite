import { useCallback, useMemo } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import { useSelector } from 'react-redux';

import { useIsFeeRefetchDisabled } from '@suite/fees';
import { Translation } from '@suite/intl';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { type TokenAddress } from '@suite-common/tokens';
import {
    TRADING_FORM_OUTPUT_AMOUNT,
    TRADING_FORM_OUTPUT_FIAT,
    TRADING_FORM_SEND_CRYPTO_CURRENCY_SELECT,
    type TradingFormAccountRootState,
    type TradingSellFormProps,
    type TradingSellType,
    isCountrySubdivisionRequired,
    selectTradingSellQuotes,
    selectTradingSellSupportedCryptoIds,
    selectTradingSendAccount,
} from '@suite-common/trading';
import { useFetchFees } from '@suite-common/wallet-core';
import { Column, Row } from '@trezor/components';
import { useCurrentRef } from '@trezor/react-utils';

import { useSelectedTradingAsset } from '#src/hooks/wallet/trading/form/common/useSelectedTradingAsset';
import { useTradingAssetDecimals } from '#src/hooks/wallet/trading/form/common/useTradingAssetDecimals';
import { useTradingFormContext } from '#src/hooks/wallet/trading/form/useTradingCommonForm';
import { TradingFormInputCountry } from '#src/views/wallet/trading/common/TradingForm/TradingFormInput/TradingFormInputCountry/TradingFormInputCountry';
import { TradingFormInputCurrency } from '#src/views/wallet/trading/common/TradingForm/TradingFormInput/TradingFormInputCurrency';
import { TradingFormInputBaseCurrencyAmount } from '#src/views/wallet/trading/common/TradingForm/TradingFormInput/TradingFormInputFiatCrypto/TradingFormInputBaseCurrencyAmount';
import { TradingFormInputCryptoAmount } from '#src/views/wallet/trading/common/TradingForm/TradingFormInput/TradingFormInputFiatCrypto/TradingFormInputCryptoAmount';
import { TradingFormInputFiat } from '#src/views/wallet/trading/common/TradingForm/TradingFormInput/TradingFormInputFiatCrypto/TradingFormInputFiat';
import { TradingFormInputPaymentMethod } from '#src/views/wallet/trading/common/TradingForm/TradingFormInput/TradingFormInputPaymentMethod/TradingFormInputPaymentMethod';

import { TradingFormCard } from './TradingFormCard';
import { TradingFractionButtons } from './TradingFractionButtons';
import { TradingSelectedOfferProvider } from '../TradingSelectedOffer/TradingSelectedOfferProvider';
import { AssetPickerInputBalance } from './TradingFormInput/TradingFormInputAssetPicker/AssetPickerInput/AssetPickerInputBalance';
import { TradingFormInputCountrySubdivision } from './TradingFormInput/TradingFormInputCountry/TradingFormInputCountrySubdivision';
import {
    TradingFormInputSellAsset,
    type TradingFormInputSellAssetProps,
} from './TradingFormInput/TradingFormInputSellAsset/TradingFormInputSellAsset';
import { TradingFormSection } from './TradingFormSection';
import { TradingNetworkReserveBanner } from './TradingNetworkReserveBanner';
import { useTradingAmountLimitFill } from './useTradingAmountLimitFill';

export const TradingSellFormInputs = () => {
    const context = useTradingFormContext<TradingSellType>();
    const quotes = useSelector(selectTradingSellQuotes);

    const {
        type,
        form: { helpers },
        shouldSendInSats,
        showReserveBanner,
    } = context;
    const asset = useSelectedTradingAsset(type);
    const account = useSelector((state: TradingFormAccountRootState) =>
        selectTradingSendAccount(state, type, selectSelectedDeviceKey(state)),
    );
    const isRefetchDisabled = useIsFeeRefetchDisabled();

    useFetchFees({ networkSymbol: account?.symbol, isRefetchDisabled });

    const {
        control,
        formState: { errors },
    } = useFormContext<TradingSellFormProps>();

    const [outputs, sendCryptoSelect, countrySelect] = useWatch({
        control,
        name: ['outputs', 'sendCryptoSelect', 'countrySelect'],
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

    const onCryptoCurrencyChangeRef = useCurrentRef(helpers.onCryptoCurrencyChange);
    const handleSellAssetSelect = useCallback<TradingFormInputSellAssetProps['onAssetSelect']>(
        async asset => {
            await onCryptoCurrencyChangeRef.current(asset);
        },
        [onCryptoCurrencyChangeRef],
    );
    const sellSupportedCryptoIds = useSelector(selectTradingSellSupportedCryptoIds);

    const countryRequiresSubdivision = isCountrySubdivisionRequired(countrySelect?.value);

    const amountLimitFillParams = {
        cryptoInputName: TRADING_FORM_OUTPUT_AMOUNT,
        fiatInputName: TRADING_FORM_OUTPUT_FIAT,
        isInSats: shouldSendInSats,
        cryptoDecimals: sendAssetDecimals,
    } as const;
    const cryptoAmountError = errors.outputs?.[0]?.amount;
    const fiatAmountError = errors.outputs?.[0]?.fiat;
    const fillCryptoAmountLimit = useTradingAmountLimitFill({
        ...amountLimitFillParams,
        errorType: cryptoAmountError?.type,
    });
    const fillFiatAmountLimit = useTradingAmountLimitFill({
        ...amountLimitFillParams,
        errorType: fiatAmountError?.type,
    });

    return (
        <Column gap={20}>
            <TradingFormCard>
                <TradingFormSection
                    title={<Translation id="TR_TRADING_YOU_PAY" />}
                    errorMessage={cryptoAmountError?.message}
                    onErrorClick={fillCryptoAmountLimit}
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
                            inputLabel="TR_TRADING_YOU_SELL"
                            inputPlaceholder="TR_SELECT_TOKEN"
                            includedCryptoIds={sellSupportedCryptoIds}
                            onAssetSelect={handleSellAssetSelect}
                        />
                    </Row>
                    <Row gap={8} justifyContent="space-between" alignItems="center" minHeight={20}>
                        <TradingFormInputBaseCurrencyAmount
                            cryptoInputName={TRADING_FORM_OUTPUT_AMOUNT}
                            fiatInputName={TRADING_FORM_OUTPUT_FIAT}
                            symbol={asset?.symbol}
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
                    {showReserveBanner && asset && (
                        <TradingNetworkReserveBanner
                            symbol={asset.symbol}
                            contractAddress={tokenAddress}
                        />
                    )}
                </TradingFormSection>

                <TradingFormSection
                    title={<Translation id="TR_TRADING_YOU_GET" />}
                    errorMessage={fiatAmountError?.message}
                    onErrorClick={fillFiatAmountLimit}
                    data-testid="@trading/form/you-get"
                >
                    <Row gap={12} alignItems="center">
                        <TradingFormInputFiat
                            cryptoInputName={TRADING_FORM_OUTPUT_AMOUNT}
                            fiatInputName={TRADING_FORM_OUTPUT_FIAT}
                            cryptoSelectName={TRADING_FORM_SEND_CRYPTO_CURRENCY_SELECT}
                        />
                        <TradingFormInputCurrency />
                    </Row>
                </TradingFormSection>
            </TradingFormCard>
            <TradingFormCard>
                <TradingFormInputCountry label="TR_TRADING_COUNTRY" />
                {countryRequiresSubdivision && (
                    <TradingFormInputCountrySubdivision
                        label="TR_TRADING_COUNTRY_SUBDIVISION"
                        country={countrySelect}
                    />
                )}
                {!!quotes.length && account && (
                    <TradingFormInputPaymentMethod label="TR_TRADING_RECEIVE_METHOD" />
                )}

                <TradingSelectedOfferProvider />
            </TradingFormCard>
        </Column>
    );
};
