import { useWatch } from 'react-hook-form';

import { useBitcoinAmountUnit } from '@suite/amount';
import { selectSelectedDeviceKey } from '@suite-common/device';
import {
    TRADING_FORM_AMOUNT_IN_CRYPTO,
    TRADING_FORM_CRYPTO_TOKEN,
    TRADING_FORM_OUTPUT_AMOUNT,
    TRADING_FORM_OUTPUT_CURRENCY,
    TRADING_FORM_OUTPUT_FIAT,
    TRADING_FORM_OUTPUT_MAX,
    TRADING_FORM_SEND_CRYPTO_CURRENCY_SELECT,
    type TradingSellFormProps,
} from '@suite-common/trading';
import {
    selectIsNetworkReserveEnabled,
    selectVisibleDeviceAccounts,
} from '@suite-common/wallet-core';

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

type UseSellFormInputsProps = TradingUseFormActionsProps<TradingSellFormProps>;

export const useSellFormInputs = ({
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
}: UseSellFormInputsProps): TradingUseFormActionsReturnProps => {
    const isNetworkReserveEnabled = useSelector(selectIsNetworkReserveEnabled);
    const accounts = useSelector(state =>
        selectVisibleDeviceAccounts(state, selectSelectedDeviceKey(state)),
    );

    const { setValue, getValues, clearErrors, control } = methods;

    const [sendCryptoSelect, tokenAddress, outputCurrency] = useWatch({
        control,
        name: [
            TRADING_FORM_SEND_CRYPTO_CURRENCY_SELECT,
            TRADING_FORM_CRYPTO_TOKEN,
            TRADING_FORM_OUTPUT_CURRENCY,
        ],
    });

    const { isBtcSatsAmountUnit: shouldSendInSats } = useBitcoinAmountUnit(
        sendCryptoSelect?.networkSymbol,
    );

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

    const switchToCryptoAmount = () => {
        if (!getValues(TRADING_FORM_AMOUNT_IN_CRYPTO)) {
            setValue(TRADING_FORM_AMOUNT_IN_CRYPTO, true, { shouldDirty: true });
        }

        if (getValues(TRADING_FORM_OUTPUT_FIAT)) {
            setValue(TRADING_FORM_OUTPUT_FIAT, '', { shouldDirty: true });
        }
    };

    const setRatioAmount = (divisor: number) => {
        if (!account) {
            return;
        }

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

        const isSameAmountApplied =
            getValues(TRADING_FORM_AMOUNT_IN_CRYPTO) &&
            getValues(TRADING_FORM_OUTPUT_AMOUNT) === cryptoAmountWithReserve;

        if (isSameAmountApplied) {
            setFractionButton(divisor);

            return;
        }

        clearErrors([TRADING_FORM_OUTPUT_FIAT, TRADING_FORM_OUTPUT_AMOUNT]);
        setShowReserveBanner(cryptoAmountWithReserve !== cryptoInputValue);

        setValue(TRADING_FORM_OUTPUT_AMOUNT, cryptoAmountWithReserve, { shouldDirty: true });
        switchToCryptoAmount();
        setFractionButton(divisor);
    };

    const setAllAmount = () => {
        if (!account) {
            return;
        }

        const isMaxApplied =
            getValues(TRADING_FORM_AMOUNT_IN_CRYPTO) && getValues(TRADING_FORM_OUTPUT_MAX) === 0;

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

        setFractionButton(1);
        if (!isMaxApplied) {
            clearErrors([TRADING_FORM_OUTPUT_FIAT, TRADING_FORM_OUTPUT_AMOUNT]);
            switchToCryptoAmount();
        }

        composeRequest(TRADING_FORM_OUTPUT_AMOUNT);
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
