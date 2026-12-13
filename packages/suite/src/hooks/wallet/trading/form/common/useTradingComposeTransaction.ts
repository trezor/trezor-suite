import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { type UseFormReturn, useWatch } from 'react-hook-form';

import { useBitcoinAmountUnit } from '@suite/amount';
import { useFees } from '@suite/fees';
import { isTranslationKey, useTranslation } from '@suite/intl';
import { selectSelectedDevice } from '@suite-common/device';
import {
    TRADING_EXCHANGE_FROM_ADDRESS,
    TRADING_FEE_LEVEL_PRIORITY,
    TRADING_FORM_FEE_PER_UNIT,
    TRADING_FORM_OUTPUT_ADDRESS,
    TRADING_FORM_OUTPUT_AMOUNT,
    TRADING_FORM_OUTPUT_MAX,
    type TradingExchangeFormProps,
    type TradingSellFormProps,
    deriveBitcoinSwapFromAddresses,
    getTradingBtcSwapComposeTemplate,
    tradingActions,
    useTradingInfoCatalogQuery,
} from '@suite-common/trading';
import { COMPOSE_ERROR_TYPES } from '@suite-common/wallet-constants';
import {
    deriveTronColdRecipient,
    selectAccounts,
    selectAddressDisplayType,
    selectRawNetworkFeeInfo,
} from '@suite-common/wallet-core';
import { AddressDisplayOptions } from '@suite-common/wallet-types';
import {
    asAmountSubunit,
    getConvertedOrDefaultFeeInfo,
    subunitsToUnits,
} from '@suite-common/wallet-utils';
import { useServices } from '@trezor/dependency-injection';
import { type AccountDescriptor } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { injectDispatch } from '@trezor/redux-utils';
import { BigNumber, noop } from '@trezor/utils';

import { useSelector } from '#src/hooks/suite/useSelector';
import { useCompose } from '#src/hooks/wallet/form/useCompose';
import {
    type TradingSellExchangeFormProps,
    type TradingUseComposeTransactionProps,
    type TradingUseComposeTransactionReturnProps,
    type TradingUseComposeTransactionStateProps,
} from '#src/types/trading/tradingForm';
import { getComposeAddressPlaceholder } from '#src/utils/wallet/trading/tradingUtils';

type BitcoinSwapFromAddressInputKeyParams = {
    symbol: NetworkSymbol;
    descriptor: AccountDescriptor;
    outputAmount: string | undefined;
    setMaxOutputId: number | undefined;
    availableBalance: string;
    feePerUnit: string | undefined;
    shouldSendInSats: boolean | undefined;
};

const getBitcoinSwapFromAddressInputKey = ({
    symbol,
    descriptor,
    outputAmount,
    setMaxOutputId,
    availableBalance,
    feePerUnit,
    shouldSendInSats,
}: BitcoinSwapFromAddressInputKeyParams) =>
    [
        symbol,
        descriptor,
        outputAmount ?? '',
        setMaxOutputId ?? '',
        availableBalance,
        feePerUnit ?? '',
        shouldSendInSats ? 'sats' : 'btc',
    ].join('_');

// shareable sub-hook used in useTradingSellForm & useTradingExchangeForm
export const useTradingComposeTransaction = <T extends TradingSellExchangeFormProps>({
    type,
    account,
    network,
    methods,
    setShowReserveBanner,
    shouldSuppressComposeErrors,
    isComposeErrorPending,
}: TradingUseComposeTransactionProps<T>): TradingUseComposeTransactionReturnProps => {
    const { dispatch } = useServices(injectDispatch);
    const accounts = useSelector(selectAccounts);
    const device = useSelector(selectSelectedDevice);
    const addressDisplayType = useSelector(selectAddressDisplayType);
    const { data: btcSwapComposeTemplate } = useTradingInfoCatalogQuery({
        select: getTradingBtcSwapComposeTemplate,
    });
    const { translationString } = useTranslation();
    const { shouldSendInSats } = useBitcoinAmountUnit(account?.symbol);

    const { getValues, setValue, setError, clearErrors, control } =
        methods as unknown as UseFormReturn<TradingSellFormProps | TradingExchangeFormProps>;
    const chunkify = addressDisplayType === AddressDisplayOptions.CHUNKED;
    const symbol = account?.symbol;
    const networkType = account?.networkType;
    const rawFeeInfo = useSelector(state => selectRawNetworkFeeInfo(state, symbol));
    const feeInfo = useMemo(
        () =>
            getConvertedOrDefaultFeeInfo({
                networkType: networkType ?? 'bitcoin',
                feeInfo: rawFeeInfo,
            }),
        [networkType, rawFeeInfo],
    );
    const initState = useMemo(() => ({ account, network, feeInfo }), [account, network, feeInfo]);
    const [outputAddress, outputAmount, setMaxOutputId, customFeePerUnit] = useWatch({
        control,
        name: [
            TRADING_FORM_OUTPUT_ADDRESS,
            TRADING_FORM_OUTPUT_AMOUNT,
            TRADING_FORM_OUTPUT_MAX,
            TRADING_FORM_FEE_PER_UNIT,
        ],
    });
    const [state, setState] = useState<TradingUseComposeTransactionStateProps>(initState);
    const replaceablePlaceholderRef = useRef<{ accountKey?: string; address?: string }>({});

    // Tron: derive a cold recipient for the offers fee estimate, passed via compose context.
    // Keyed on device?.state (not the device object) so signing doesn't re-fire the device call.
    const accountDescriptor = account?.descriptor;
    const accountSymbol = account?.symbol;
    const accountType = account?.accountType;
    const accountNetworkType = account?.networkType;
    const accountAvailableBalance = account?.availableBalance;
    const deviceState = device?.state;
    const stateAccountDescriptor = state.account?.descriptor;
    const stateAccountSymbol = state.account?.symbol;
    const [feeEstimationRecipient, setFeeEstimationRecipient] = useState<string | undefined>(
        undefined,
    );

    useEffect(() => {
        dispatch(tradingActions.saveComposedTransactionInfo({}));
    }, [account?.key, dispatch]);

    const deriveColdRecipient = useEffectEvent(() => {
        if (networkType !== 'tron' || !account || !network) {
            return undefined;
        }

        return deriveTronColdRecipient({
            account,
            network,
            accounts,
            device,
        });
    });

    useEffect(() => {
        if (networkType !== 'tron' || !accountDescriptor || !accountSymbol || !network) {
            setFeeEstimationRecipient(undefined);

            return;
        }
        void accountType;
        void deviceState;

        const recipientPromise = deriveColdRecipient();
        if (!recipientPromise) {
            setFeeEstimationRecipient(undefined);

            return;
        }

        let isMounted = true;
        recipientPromise.then(recipient => {
            if (isMounted) setFeeEstimationRecipient(recipient);
        });

        return () => {
            isMounted = false;
        };
    }, [accountDescriptor, accountSymbol, accountType, networkType, deviceState, network]);

    const composeContext = useMemo(() => {
        if (!state.account || !state.network) {
            return undefined;
        }

        return {
            account: state.account,
            network: state.network,
            feeInfo: state.feeInfo,
            feeEstimationRecipient,
            assumeNewAccount: true,
        };
    }, [state, feeEstimationRecipient]);

    // Keep `formState` as its own binding: the spread object is a react-hook-form ref that
    // never changes identity, so without it the React Compiler caches these arguments once and
    // `useCompose` and `useFees` read validation errors frozen at their first-render value.
    const { formState } = methods;

    // sub-hook, Composing transaction
    const {
        isLoading: isComposing,
        hasComposeFailed,
        composeRequest,
        composedLevels,
        onFeeLevelChange,
        setComposedLevels,
    } = useCompose({
        ...methods,
        setError: noop,
        formState,
        state: composeContext,
    });

    // sub-hook, FeeLevels handler
    const { changeFeeLevel, selectedFee } = useFees({
        defaultValue: 'normal',
        feeInfo,
        onChange: onFeeLevelChange,
        composeRequest,
        ...methods,
        formState,
    });

    const syncPlaceholderAndComposeState = useEffectEvent(async (isMounted: () => boolean) => {
        if (!account || !network) {
            setState(initState);
            setComposedLevels(undefined);

            return;
        }

        const isSameDescriptor = state.account?.descriptor === initState.account?.descriptor;
        const isSameSymbol = state.account?.symbol === initState.account?.symbol;
        const hasAccountChanged = !(isSameDescriptor && isSameSymbol);

        const accountKey =
            initState.account && `${initState.account.symbol}:${initState.account.descriptor}`;
        if (replaceablePlaceholderRef.current.accountKey !== accountKey) {
            replaceablePlaceholderRef.current = {
                accountKey,
                address: getValues('outputs')?.[0]?.address,
            };
        }

        // update fee info only if the block height has increased.
        // note: This approach may not be ideal for Bitcoin, as fees can change within the same block
        const hasFeeInfoChanged = feeInfo.blockHeight - state.feeInfo.blockHeight > 0;

        if (
            !hasAccountChanged &&
            (outputAddress || account.symbol === 'ada') &&
            !hasFeeInfoChanged
        ) {
            return;
        }

        const address: string = await getComposeAddressPlaceholder(
            account,
            network,
            device,
            accounts,
            chunkify,
        );

        if (!isMounted()) {
            return;
        }

        const currentOutput = getValues('outputs')?.[0];

        if (currentOutput && typeof address === 'string') {
            const isReplaceable =
                currentOutput.address !== address &&
                (!currentOutput.address ||
                    currentOutput.address === replaceablePlaceholderRef.current.address);
            if (isReplaceable) {
                setValue(TRADING_FORM_OUTPUT_ADDRESS, address);
            }
            setState(initState);
        }
    });

    useEffect(() => {
        let isMounted = true;

        void accountSymbol;
        void accountDescriptor;
        void chunkify;
        void device;
        void network;
        void stateAccountDescriptor;
        void stateAccountSymbol;
        void feeInfo;
        void outputAddress;
        void type;

        syncPlaceholderAndComposeState(() => isMounted);

        return () => {
            isMounted = false;
        };
    }, [
        accountSymbol,
        accountDescriptor,
        chunkify,
        device,
        network,
        stateAccountDescriptor,
        stateAccountSymbol,
        feeInfo,
        outputAddress,
        type,
    ]);

    useEffect(() => {
        if (!composedLevels) return;

        const values = getValues();
        const { setMaxOutputId } = values;
        const selectedFeeLevel = selectedFee || 'normal';
        const composed = composedLevels[selectedFeeLevel];

        if (!composed) return;

        if (composed.type === 'error' && !isComposeErrorPending) {
            if (shouldSuppressComposeErrors) {
                clearErrors(TRADING_FORM_OUTPUT_AMOUNT);
            } else if (isTranslationKey(composed.errorMessage?.id)) {
                setError(TRADING_FORM_OUTPUT_AMOUNT, {
                    type: COMPOSE_ERROR_TYPES.COMPOSE,
                    message: translationString(
                        composed.errorMessage.id ===
                            'AMOUNT_NOT_ENOUGH_CURRENCY_FEE_WITH_ETH_AMOUNT'
                            ? 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE'
                            : composed.errorMessage.id,
                        composed.errorMessage.values,
                    ),
                });
            }
        }

        if (composed.type === 'final' || composed.type === 'nonfinal') {
            const currentOutputAmount = values.outputs?.[0]?.amount;

            // BTC swap max is derived below once the compose template is loaded, so that extra
            // outputs from trading config are included. Until then, use composed.max.
            const isBtcExchangeSwap =
                type === 'exchange' && accountNetworkType === 'bitcoin' && !!btcSwapComposeTemplate;

            const maxAmount =
                type === 'exchange'
                    ? (TRADING_FEE_LEVEL_PRIORITY.map(label => {
                          const level = composedLevels[label];

                          return level?.type === 'error' ? undefined : level?.max;
                      }).find(Boolean) ?? composed.max)
                    : composed.max;

            if (typeof setMaxOutputId === 'number' && maxAmount && !isBtcExchangeSwap) {
                const currentBN = new BigNumber(currentOutputAmount || '0');
                const composedMaxBN = new BigNumber(maxAmount);

                if (!currentBN.isEqualTo(composedMaxBN)) {
                    setShowReserveBanner(true);
                    setValue(TRADING_FORM_OUTPUT_AMOUNT, maxAmount, {
                        shouldValidate: true,
                        shouldDirty: true,
                    });
                }
                clearErrors(TRADING_FORM_OUTPUT_AMOUNT);
            }

            dispatch(
                tradingActions.saveComposedTransactionInfo({
                    selectedFee: selectedFeeLevel,
                    composed,
                }),
            );

            setValue('estimatedFeeLimit', composed.estimatedFeeLimit, { shouldDirty: true });
        }
    }, [
        composedLevels,
        selectedFee,
        clearErrors,
        dispatch,
        getValues,
        setError,
        setValue,
        setShowReserveBanner,
        translationString,
        shouldSuppressComposeErrors,
        isComposeErrorPending,
        type,
        accountNetworkType,
        btcSwapComposeTemplate,
    ]);

    // Eagerly derive fromAddress and swap amount for Bitcoin exchange swaps.
    // This runs when the output amount changes, completing before the 500ms debounce
    // in useTradingFormActions fires handleChange, so the first quote request
    // already includes the correct fromAddress and swap-adjusted amount.
    const currentFeeLevel = selectedFee || 'normal';
    const feePerUnit =
        currentFeeLevel === 'custom'
            ? customFeePerUnit
            : feeInfo.levels.find(l => l.label === currentFeeLevel)?.feePerUnit;
    const prevFromAddressInputs = useRef<string | undefined>(undefined);

    const deriveBtcSwapAddresses = useEffectEvent((isCancelled: () => boolean) => {
        if (type !== 'exchange' || !account || !network || account.networkType !== 'bitcoin') {
            return;
        }
        if (!btcSwapComposeTemplate) {
            prevFromAddressInputs.current = undefined;

            return;
        }
        if (!outputAmount && typeof setMaxOutputId !== 'number') {
            return;
        }

        const inputKey = getBitcoinSwapFromAddressInputKey({
            symbol: account.symbol,
            descriptor: account.descriptor,
            outputAmount,
            setMaxOutputId,
            availableBalance: account.availableBalance,
            feePerUnit,
            shouldSendInSats,
        });
        if (prevFromAddressInputs.current === inputKey) return;
        prevFromAddressInputs.current = inputKey;

        setValue(TRADING_EXCHANGE_FROM_ADDRESS, undefined, { shouldDirty: true });

        deriveBitcoinSwapFromAddresses({
            account,
            network,
            sendStringAmount: outputAmount ?? '',
            decimals: network.decimals,
            setMaxOutputId,
            feePerUnit,
            shouldSendInSats,
            btcSwapComposeTemplate,
        }).then(result => {
            if (isCancelled()) return;

            const fromAddress = result?.addresses?.join(';');
            if (fromAddress) {
                setValue(TRADING_EXCHANGE_FROM_ADDRESS, fromAddress, { shouldDirty: true });
            } else {
                setValue(TRADING_EXCHANGE_FROM_ADDRESS, undefined, { shouldDirty: true });
            }

            // For max amount swaps, update the amount to reflect the true maximum
            // after accounting for swap-specific extra outputs.
            const resultAmount = result?.amount;
            if (typeof setMaxOutputId === 'number' && resultAmount) {
                const swapAmount = shouldSendInSats
                    ? resultAmount
                    : subunitsToUnits({
                          value: asAmountSubunit(new BigNumber(resultAmount)),
                          symbol: account.symbol,
                      }).toString();

                // Pre-update the ref to the inputKey that will result from the new amount,
                // preventing the effect from re-running when setValue triggers a values change.
                prevFromAddressInputs.current = getBitcoinSwapFromAddressInputKey({
                    symbol: account.symbol,
                    descriptor: account.descriptor,
                    outputAmount: swapAmount,
                    setMaxOutputId,
                    availableBalance: account.availableBalance,
                    feePerUnit,
                    shouldSendInSats,
                });

                setValue(TRADING_FORM_OUTPUT_AMOUNT, swapAmount, {
                    shouldValidate: true,
                    shouldDirty: true,
                });
                clearErrors(TRADING_FORM_OUTPUT_AMOUNT);
            }
        });
    });

    useEffect(() => {
        let cancelled = false;

        void type;
        void accountSymbol;
        void accountDescriptor;
        void accountNetworkType;
        void accountAvailableBalance;
        void network;
        void outputAmount;
        void setMaxOutputId;
        void shouldSendInSats;
        void feePerUnit;
        void btcSwapComposeTemplate;

        deriveBtcSwapAddresses(() => cancelled);

        return () => {
            cancelled = true;
        };
    }, [
        type,
        accountSymbol,
        accountDescriptor,
        accountNetworkType,
        accountAvailableBalance,
        network,
        outputAmount,
        setMaxOutputId,
        shouldSendInSats,
        feePerUnit,
        btcSwapComposeTemplate,
    ]);

    return {
        ...state,
        isComposing,
        hasComposeFailed,
        composedLevels,
        feeInfo,
        changeFeeLevel,
        composeRequest,
        setComposedLevels,
    };
};
