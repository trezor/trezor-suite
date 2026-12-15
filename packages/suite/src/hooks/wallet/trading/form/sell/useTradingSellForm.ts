import { useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';

import { useBitcoinAmountUnit } from '@suite/amount';
import {
    TRADING_FORM_AMOUNT_IN_CRYPTO,
    TRADING_FORM_OUTPUT_AMOUNT,
    TRADING_FORM_OUTPUT_FIAT,
    type TradingAmountLimitProps,
    type TradingSellFormProps,
    getSellQuoteShortfall,
    hasTradingSellProviders,
    isSellFiatTrade,
    selectTradingComposedTransactionInfo,
    selectTradingSellAmountLimits,
    selectTradingSellFormValues,
    selectTradingSellIsLoading,
    selectTradingSellQuotesRequest,
    selectTradingSendAccount,
    tradingSellActions,
    useTradingInfoCatalogQuery,
    useTradingSellCatalogQuery,
} from '@suite-common/trading';
import { getNetwork } from '@suite-common/wallet-config';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useSelector } from '#src/hooks/suite/useSelector';
import { useSolanaSubscribeBlocks } from '#src/hooks/wallet/form/useSolanaSubscribeBlocks';
import { useTradingAmountUnitSync } from '#src/hooks/wallet/trading/form/common/useTradingAmountUnitSync';
import { useTradingComposeTransaction } from '#src/hooks/wallet/trading/form/common/useTradingComposeTransaction';
import { type TradingSellFormContextProps } from '#src/types/trading/tradingForm';

import { useSellFormInputs } from './useSellFormInputs';
import { useSellQuotes } from './useSellQuotes';
import { useTradingSellFormDefaultValues } from './useTradingSellFormDefaultValues';
import { useTradingClearStaleQuotes } from '../common/useTradingClearStaleQuotes';
import { useTradingFormReset } from '../common/useTradingFormReset';
import { useTradingFormAccount } from '../useTradingFormAccount';

export const useTradingSellForm = (): TradingSellFormContextProps => {
    // React Compiler: react-hook-form edits `formState.errors` in place, so the object keeps one
    // identity until the next `reset` and a compiled `Object.keys` of it is never recomputed --
    // `isFormInvalid` would miss every error added or cleared between resets. Naming `formState`,
    // as the return value below does, cannot help: the guard compares the errors object itself.
    // Remove once form validity derives from a value that changes identity when an error is added
    // or cleared.
    'use no memo';

    const type = 'sell';
    const { dispatch } = useServices(injectDispatch);
    const isLoading = useSelector(selectTradingSellIsLoading);
    const savedFormValues = useSelector(selectTradingSellFormValues);
    const {
        data: sellCatalog,
        isLoading: isSellCatalogLoading,
        isPending: isSellCatalogPending,
    } = useTradingSellCatalogQuery();
    const { isPending: isInfoCatalogPending } = useTradingInfoCatalogQuery();
    const amountLimits = useSelector(selectTradingSellAmountLimits);
    const quotesRequest = useSelector(selectTradingSellQuotesRequest);

    const [showReserveBanner, setShowReserveBanner] = useState<boolean>(false);

    const { tradingAccountKey: accountKey, defaultCryptoId } = useTradingFormAccount(type);

    const account = useSelector(state => selectTradingSendAccount(state, type));

    const composedTransactionInfo = useSelector(selectTradingComposedTransactionInfo);

    const network = account ? getNetwork(account.symbol) : undefined;
    const { isBtcSatsAmountUnit: shouldSendInSats } = useBitcoinAmountUnit(account?.symbol);

    const { defaultValues } = useTradingSellFormDefaultValues(
        accountKey,
        defaultCryptoId,
        sellCatalog?.country,
        sellCatalog?.countrySubdivision,
    );
    const initialValues = savedFormValues ?? defaultValues;
    const methods = useForm<TradingSellFormProps>({
        mode: 'onChange',
        defaultValues: initialValues,
    });
    const { register, reset, control, formState, getValues } = methods;
    // Watch only those values that are relevant in the render function
    const [outputAmount, outputFiat, amountInCrypto] = useWatch({
        control,
        name: [TRADING_FORM_OUTPUT_AMOUNT, TRADING_FORM_OUTPUT_FIAT, TRADING_FORM_AMOUNT_IN_CRYPTO],
    });
    const activeAmount = amountInCrypto ? outputAmount : outputFiat;

    const formIsValid = Object.keys(formState.errors).length === 0;
    const hasValues = !!activeAmount;
    const isAmountEmpty = activeAmount === '';
    const noProviders = !hasTradingSellProviders(sellCatalog);

    const setAmountLimits = (limits: TradingAmountLimitProps | undefined) => {
        dispatch(tradingSellActions.setAmountLimits(limits));
    };

    const {
        isComposing,
        hasComposeFailed,
        composedLevels,
        feeInfo,
        changeFeeLevel,
        setComposedLevels,
        composeRequest,
    } = useTradingComposeTransaction<TradingSellFormProps>({
        type: 'sell',
        account,
        network,
        methods,
        setShowReserveBanner,
    });

    const isFormLoadingBase =
        isSellCatalogLoading || formState.isSubmitting || isLoading || isComposing;
    const isFormInvalid = !(formIsValid && hasValues);

    useTradingAmountUnitSync({
        networkSymbol: account?.symbol,
        methods,
        cryptoInputName: TRADING_FORM_OUTPUT_AMOUNT,
    });

    const { isScheduledQuotesRefresh } = useSellQuotes({
        methods,
        network,
        shouldSendInSats,
        composeRequestCallback: () => {
            if (!getValues(TRADING_FORM_AMOUNT_IN_CRYPTO)) {
                return;
            }

            composeRequest(TRADING_FORM_OUTPUT_AMOUNT);
        },
    });

    const isFormLoading = isFormLoadingBase || isScheduledQuotesRefresh;
    const isLoadingOrInvalid = noProviders || isFormLoading || isFormInvalid;

    const helpers = useSellFormInputs({
        account,
        methods,
        setAmountLimits,
        changeFeeLevel,
        composeRequest,
        setComposedLevels,
        setAccountOnChange: newAccount => {
            dispatch(tradingSellActions.setTradingAccountKey(newAccount.key));
        },
        composedLevels,
        composedTransactionInfo,
        setShowReserveBanner,
    });

    // react-hook-form auto register custom form fields (without HTMLElement)
    useEffect(() => {
        register('options');
        register('outputs');
        register('setMaxOutputId');
    }, [register]);

    useTradingClearStaleQuotes({ type, isAmountEmpty });

    useTradingFormReset({
        // The default asset is built from the coin info, which can arrive after the sell catalog.
        isInfoReady: !isSellCatalogPending && !isInfoCatalogPending,
        reset,
        defaultValues: initialValues,
    });

    // Subscribe to blocks for Solana, since they are not fetched globally
    useSolanaSubscribeBlocks(account);

    return {
        type,
        form: {
            state: {
                isFormLoading,
                isFormInvalid,
                isLoadingOrInvalid,
            },
            helpers,
        },
        ...methods,
        // The spread copies react-hook-form's ref object, whose `formState` is replaced by a
        // new proxy on every update. Naming it puts a moving dependency in the compiler's guard,
        // so this context value is rebuilt when validation state changes.
        formState,
        methods,
        composedLevels,
        feeInfo,
        isComposing,
        hasComposeFailed,
        amountLimits,
        network,
        shouldSendInSats,
        isAmountEmpty,
        changeFeeLevel,
        composeRequest,
        setAmountLimits,
        showReserveBanner,
        setShowReserveBanner,
        getQuoteShortfall: quote =>
            isSellFiatTrade(quote) ? getSellQuoteShortfall(quote, quotesRequest) : null,
    };
};
