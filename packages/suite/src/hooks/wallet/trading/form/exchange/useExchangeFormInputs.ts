import { useWatch } from 'react-hook-form';

import { useBitcoinAmountUnit } from '@suite/amount';
import { selectSelectedDeviceKey } from '@suite-common/device';
import {
    TRADING_FORM_CRYPTO_TOKEN,
    TRADING_FORM_OUTPUT_AMOUNT,
    TRADING_FORM_OUTPUT_CURRENCY,
    TRADING_FORM_OUTPUT_FIAT,
    TRADING_FORM_OUTPUT_MAX,
    TRADING_FORM_SEND_CRYPTO_CURRENCY_SELECT,
    type TradingExchangeFormProps,
    tradingExchangeActions,
} from '@suite-common/trading';
import {
    selectIsNetworkReserveEnabled,
    selectVisibleDeviceAccounts,
} from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useSelector } from '#src/hooks/suite/useSelector';
import { useTradingCryptoAssetChange } from '#src/hooks/wallet/trading/form/common/useTradingCryptoAssetChange';
import { useTradingFiatCryptoAmount } from '#src/hooks/wallet/trading/form/common/useTradingFiatCryptoAmount';
import { useTradingSendAssetBalance } from '#src/hooks/wallet/trading/form/common/useTradingSendAssetBalance';
import {
    type TradingUseFormActionsProps,
    type TradingUseFormActionsReturnProps,
} from '#src/types/trading/tradingForm';
import {
    calcMaxTokenAmount,
    calcRatioAmount,
} from '#src/utils/wallet/trading/sellExchangeAmountUtils';

type UseExchangeFormInputsProps = TradingUseFormActionsProps<TradingExchangeFormProps>;

export const useExchangeFormInputs = ({
    account,
    methods,
    setAmountLimits,
    changeFeeLevel,
    composeRequest,
    setComposedLevels,
    composedLevels,
    composedTransactionInfo,
    setShowReserveBanner,
    setAccountOnChange,
}: UseExchangeFormInputsProps): TradingUseFormActionsReturnProps => {
    const { dispatch } = useServices(injectDispatch);
    const { isBtcSatsAmountUnit: shouldSendInSats } = useBitcoinAmountUnit(account?.symbol);
    const isNetworkReserveEnabled = useSelector(selectIsNetworkReserveEnabled);
    const accounts = useSelector(state =>
        selectVisibleDeviceAccounts(state, selectSelectedDeviceKey(state)),
    );

    const { setValue, clearErrors, control } = methods;

    const [sendCryptoSelect, tokenAddress, outputCurrency] = useWatch({
        control,
        name: [
            TRADING_FORM_SEND_CRYPTO_CURRENCY_SELECT,
            TRADING_FORM_CRYPTO_TOKEN,
            TRADING_FORM_OUTPUT_CURRENCY,
        ],
    });

    const { tokenData, isBalanceZero, networkDecimals, tradingFiatValues, feeInUnits } =
        useTradingSendAssetBalance({
            account,
            sendCryptoSelect,
            tokenAddress,
            outputCurrency,
            composedLevels,
            composedTransactionInfo,
        });

    const { fractionButton, setFractionButton, onFiatCurrencyChange } = useTradingFiatCryptoAmount({
        methods,
    });

    const { onCryptoCurrencyChange } = useTradingCryptoAssetChange({
        account,
        accounts,
        methods,
        tradingFiatValues,
        setAmountLimits,
        changeFeeLevel,
        setComposedLevels,
        setAccountOnChange,
    });

    const setRatioAmount = (divisor: number) => {
        if (!account) {
            return;
        }

        clearErrors([TRADING_FORM_OUTPUT_FIAT, TRADING_FORM_OUTPUT_AMOUNT]);

        const { cryptoInputValue, cryptoAmountWithReserve } = calcRatioAmount({
            divisor,
            balance: tokenData ? tokenData.balance || '0' : account.formattedBalance,
            decimals: tokenData ? tokenData.decimals : networkDecimals,
            networkDecimals,
            shouldSendInSats,
            isNetworkReserveEnabled,
            symbol: account.symbol,
            contractAddress: tokenAddress ?? tokenData?.contract,
            formattedBalance: account.formattedBalance,
            fee: feeInUnits?.toString(),
        });

        setShowReserveBanner(cryptoAmountWithReserve !== cryptoInputValue);

        setValue(TRADING_FORM_OUTPUT_AMOUNT, cryptoAmountWithReserve, { shouldDirty: true });
        setFractionButton(divisor);
    };

    const setAllAmount = () => {
        if (!account) {
            return;
        }

        if (tokenData) {
            const cryptoInputValue = calcMaxTokenAmount({
                balance: tokenData.balance || '0',
                decimals: tokenData.decimals,
                networkDecimals,
                shouldSendInSats,
            });

            setValue(TRADING_FORM_OUTPUT_AMOUNT, cryptoInputValue, { shouldDirty: true });
        }

        setValue(TRADING_FORM_OUTPUT_MAX, 0, { shouldDirty: true });
        clearErrors([TRADING_FORM_OUTPUT_FIAT, TRADING_FORM_OUTPUT_AMOUNT]);

        setFractionButton(1);

        // Exchange delta vs sell: a fresh max amount invalidates the previously selected quote.
        dispatch(tradingExchangeActions.saveSelectedQuote(undefined));

        composeRequest(TRADING_FORM_OUTPUT_AMOUNT);
        setValue(TRADING_FORM_OUTPUT_FIAT, '', { shouldDirty: true });
    };

    return {
        isBalanceZero,

        onFiatCurrencyChange,
        onCryptoCurrencyChange,
        setRatioAmount,
        setAllAmount,

        fractionButton,
        setFractionButton,
    };
};
