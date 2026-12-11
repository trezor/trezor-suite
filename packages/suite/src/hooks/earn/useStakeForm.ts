import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useDebounce } from 'react-use';

import type { AmountLimitProps } from '@suite/amount';
import { selectIsStakingOperationPending } from '@suite-common/earn-staking';
import { getNetwork } from '@suite-common/wallet-config';
import {
    getMaxStakeAmount,
    getStakeFormsDefaultValues,
    getStakingContractAddress,
    getStakingLimitsByNetworkSymbol,
    selectBaseCurrency,
    selectFiatRatesByFiatRateKey,
    selectRawNetworkFeeInfo,
    selectVotingDelegationOption,
    useFormDraft,
} from '@suite-common/wallet-core';
import { type Account, type StakeFormState } from '@suite-common/wallet-types';
import {
    fromBaseCurrencyToCryptoUnit,
    getConvertedOrDefaultFeeInfo,
    getFiatRateKey,
    toFiatCurrency,
} from '@suite-common/wallet-utils';
import { useServices } from '@trezor/dependency-injection';
import { fromWei } from '@trezor/network-ethereum-suite-common';
import { useCurrentRef } from '@trezor/react-utils';
import { injectDispatch } from '@trezor/redux-utils';
import { isChanged, throwError } from '@trezor/utils';
import { BigNumber } from '@trezor/utils/src/bigNumber';

import { signTransactionThunk } from '#src/actions/wallet/stakeActions';
import { useSelector } from '#src/hooks/suite/useSelector';
import { CRYPTO_INPUT, FIAT_INPUT, OUTPUT_AMOUNT } from '#src/types/earn/earnFormFields';

import { type StakeContextValues } from '../../components/earn/forms/StakeFormContext';
import { useFees } from '../wallet/form/useFees';
import { useStakeCompose } from '../wallet/form/useStakeCompose';

export const StakeFormContext = createContext<StakeContextValues | null>(null);
StakeFormContext.displayName = 'StakeFormContext';

type UseStakeFormProps = {
    account: Account;
};

export const useStakeForm = ({ account }: UseStakeFormProps): StakeContextValues => {
    const { dispatch } = useServices(injectDispatch);
    const network = getNetwork(account.symbol);

    const baseCurrencyCode = useSelector(selectBaseCurrency);
    const networkFees = useSelector(state => selectRawNetworkFeeInfo(state, account.symbol));
    const selectedVotingDelegation = useSelector(state =>
        selectVotingDelegationOption(state, account.key),
    );

    const [currency, setCurrency] = useState<'crypto' | 'fiat' | undefined>(undefined);

    const currentRate = useSelector(state =>
        selectFiatRatesByFiatRateKey(
            state,
            getFiatRateKey(account.symbol, baseCurrencyCode),
            'current',
        ),
    );

    const stakingLimits = useMemo(
        () => getStakingLimitsByNetworkSymbol(account.symbol),
        [account.symbol],
    );

    const defaultValues = useMemo(() => {
        const stakingContractAddress = getStakingContractAddress(account, 'stake');

        return {
            ...getStakeFormsDefaultValues({
                address: stakingContractAddress,
                stakeType: 'stake',
            }),
            setMaxOutputId: undefined,
        } as StakeFormState;
    }, [account]);

    const { saveDraft, draft, removeDraft } = useFormDraft<StakeFormState>('stake', account.key);
    const isDraft = !!draft;

    const state = useMemo(() => {
        const feeInfo = getConvertedOrDefaultFeeInfo({
            networkType: account.networkType,
            feeInfo: networkFees,
        });

        return {
            account,
            network,
            feeInfo,
            formValues: defaultValues,
        };
    }, [account, defaultValues, networkFees, network]);

    const methods = useForm<StakeFormState>({
        mode: 'onChange',
        defaultValues: isDraft ? draft : defaultValues,
    });

    const { register, control, formState, setValue, reset, clearErrors, getValues } = methods;

    const values = useWatch<StakeFormState>({ control });

    useEffect(() => {
        if (!isChanged(defaultValues, values)) {
            removeDraft();
        }
    }, [values, removeDraft, defaultValues]);

    // react-hook-form auto register custom form fields (without HTMLElement)
    useEffect(() => {
        register('outputs');
        register('setMaxOutputId');
    }, [register]);

    // react-hook-form reset, set default values
    useEffect(() => {
        if (!isDraft && defaultValues) {
            reset(defaultValues);
        }
    }, [reset, isDraft, defaultValues]);

    const {
        isLoading: isComposing,
        hasComposeError,
        composeRequest,
        composedLevels,
        onFeeLevelChange,
    } = useStakeCompose({
        ...methods,
        formState,
        state,
    });

    // sub-hook, FeeLevels handler
    const feeInfo = getConvertedOrDefaultFeeInfo({
        networkType: account.networkType,
        feeInfo: networkFees,
    });
    const { changeFeeLevel, selectedFee: _selectedFee } = useFees({
        defaultValue: 'normal',
        feeInfo,
        onChange: onFeeLevelChange,
        composeRequest,
        ...methods,
        formState,
    });
    const selectedFee = _selectedFee ?? 'normal';

    const composeRequestRef = useCurrentRef(composeRequest);

    useEffect(() => {
        if (account.networkType !== 'cardano') return;

        composeRequestRef.current();
    }, [account.networkType, composeRequestRef, selectedVotingDelegation]);

    useDebounce(
        () => {
            if (
                formState.isDirty &&
                !formState.isValidating &&
                Object.keys(formState.errors).length === 0 &&
                !isComposing
            ) {
                saveDraft(values as StakeFormState);
            }
        },
        200,
        [
            saveDraft,
            values,
            formState.errors,
            formState.isDirty,
            formState.isValidating,
            isComposing,
        ],
    );

    const composedFee = useMemo(() => {
        const transactionInfo = composedLevels?.[selectedFee];

        return transactionInfo !== undefined && transactionInfo.type !== 'error'
            ? fromWei(transactionInfo.fee).toEther('bignumber')
            : new BigNumber('0');
    }, [composedLevels, selectedFee]);

    const amountLimits: AmountLimitProps | undefined = useMemo(() => {
        if (stakingLimits === null) {
            return;
        }

        const maxCrypto = new BigNumber(account.formattedBalance)
            .minus(stakingLimits.MIN_BALANCE_FOR_FEE_BUFFER)
            .toString();

        return {
            currency: account.symbol,
            minCrypto: stakingLimits.MIN_AMOUNT_FOR_STAKING.toString(),
            maxCrypto,
            minFiat:
                toFiatCurrency({
                    amount: stakingLimits.MIN_AMOUNT_FOR_STAKING.toString(),
                    rate: currentRate?.rate,
                })?.toFixed(2, BigNumber.ROUND_CEIL) ?? undefined,
            maxFiat:
                toFiatCurrency({ amount: maxCrypto, rate: currentRate?.rate })?.toFixed(2) ??
                undefined,
        };
    }, [stakingLimits, account.symbol, account.formattedBalance, currentRate?.rate]);

    const showAdviceBanner = useMemo(() => {
        const amount = new BigNumber(values.cryptoInput || '0');
        const balance = new BigNumber(account.formattedBalance || '0');
        const balanceMinusFee = balance.minus(composedFee);

        return (
            stakingLimits != null &&
            amount.gt(balanceMinusFee.minus(stakingLimits.MIN_FOR_WITHDRAWALS)) &&
            amount.lt(balanceMinusFee) &&
            amount.gte(stakingLimits.MIN_AMOUNT_FOR_STAKING)
        );
    }, [stakingLimits, values.cryptoInput, account.formattedBalance, composedFee]);

    const { isAmountForWithdrawalWarningShown, isLessAmountForWithdrawalWarningShown } =
        useMemo(() => {
            const isSetMax = values.setMaxOutputId != undefined;
            if (!isSetMax || !stakingLimits) {
                return {
                    isAmountForWithdrawalWarningShown: false,
                    isLessAmountForWithdrawalWarningShown: false,
                };
            }

            const balance = new BigNumber(account.formattedBalance || '0');
            const amount = new BigNumber(values.cryptoInput || '0');
            const diff = balance.minus(amount);

            return {
                isAmountForWithdrawalWarningShown: diff.gte(stakingLimits.MIN_FOR_WITHDRAWALS),
                isLessAmountForWithdrawalWarningShown: diff.lt(stakingLimits.MIN_FOR_WITHDRAWALS),
            };
        }, [values.setMaxOutputId, values.cryptoInput, stakingLimits, account.formattedBalance]);

    const onCryptoAmountChange = useCallback(
        async (amount: string, source: 'input' | 'max' = 'input') => {
            if (currentRate) {
                const fiatValue =
                    toFiatCurrency({ amount, rate: currentRate?.rate })?.toFixed(2) || '';

                setValue(FIAT_INPUT, fiatValue, { shouldValidate: true });
            }

            if (source != 'max') {
                setValue('setMaxOutputId', undefined, { shouldDirty: true });
            }
            setValue(OUTPUT_AMOUNT, amount || '', { shouldDirty: true });
            await composeRequest(CRYPTO_INPUT);
        },
        [composeRequest, currentRate, setValue],
    );

    const onFiatAmountChange = useCallback(
        async (amount: string) => {
            setValue('setMaxOutputId', undefined, { shouldDirty: true });

            if (!currentRate) return;

            const cryptoValue =
                fromBaseCurrencyToCryptoUnit({
                    fiatAmount: amount,
                    rate: currentRate?.rate,
                })?.toFixed(network.decimals) || '';

            setValue(CRYPTO_INPUT, cryptoValue, { shouldDirty: true, shouldValidate: true });
            setValue(OUTPUT_AMOUNT, cryptoValue, {
                shouldDirty: true,
            });
            await composeRequest(FIAT_INPUT);
        },
        [composeRequest, currentRate, network.decimals, setValue],
    );

    const setRatioAmount = useCallback(
        async (divisor: number) => {
            setValue('setMaxOutputId', undefined, { shouldDirty: true });
            clearErrors([FIAT_INPUT, CRYPTO_INPUT]);

            const amount = new BigNumber(account.formattedBalance)
                .dividedBy(divisor)
                .decimalPlaces(network.decimals)
                .toString();

            setValue(CRYPTO_INPUT, amount, { shouldDirty: true, shouldValidate: true });
            await onCryptoAmountChange(amount);
        },
        [account.formattedBalance, clearErrors, network.decimals, onCryptoAmountChange, setValue],
    );

    const setMax = useCallback(async () => {
        if (stakingLimits == null) {
            return;
        }

        setValue('setMaxOutputId', 0, { shouldDirty: true });
        clearErrors([FIAT_INPUT, CRYPTO_INPUT]);

        const amount = getMaxStakeAmount({
            balance: account.formattedBalance,
            symbol: account.symbol,
        });

        setValue(CRYPTO_INPUT, amount, { shouldDirty: true, shouldValidate: true });

        await onCryptoAmountChange(amount, 'max');
    }, [
        account.formattedBalance,
        account.symbol,
        clearErrors,
        onCryptoAmountChange,
        setValue,
        stakingLimits,
    ]);

    const clearForm = useCallback(async () => {
        removeDraft();
        reset(defaultValues);
        await composeRequest(CRYPTO_INPUT);
    }, [composeRequest, defaultValues, removeDraft, reset]);

    useEffect(() => {
        if (!composedLevels) return;
        const values = getValues();
        const { setMaxOutputId } = values;
        const selectedFeeLevel = selectedFee;
        const composed = composedLevels[selectedFeeLevel];
        if (!composed) return;

        if (composed.type === 'final') {
            if (typeof setMaxOutputId === 'number' && composed.max) {
                const { max } = composed;

                setValue(CRYPTO_INPUT, max, { shouldValidate: true, shouldDirty: true });
                setValue(OUTPUT_AMOUNT, max, { shouldValidate: true, shouldDirty: true });
                clearErrors(CRYPTO_INPUT);

                const fiatValue = currentRate
                    ? toFiatCurrency({ amount: max, rate: currentRate?.rate })?.toFixed(2)
                    : '';

                setValue(FIAT_INPUT, fiatValue || '', { shouldValidate: true, shouldDirty: true });
            }

            setValue('estimatedFeeLimit', composed.estimatedFeeLimit, { shouldDirty: true });
        }
    }, [clearErrors, composedLevels, getValues, setValue, selectedFee, currentRate]);

    const [isLoading, setIsLoading] = useState(false);

    // get response from TransactionReviewModal
    const signTx = useCallback(async () => {
        const values = getValues();
        const composedTx = composedLevels ? composedLevels[selectedFee] : undefined;

        if (composedTx?.type === 'final') {
            setIsLoading(true);
            try {
                const result = await dispatch(
                    signTransactionThunk({
                        accountKey: account.key,
                        formValues: values,
                        transactionInfo: composedTx,
                    }),
                );

                if (result?.success) {
                    clearForm();
                }
            } catch (error) {
                // The sign thunk reaches TrezorConnect, whose rejection messages may embed the
                // composed account payload, and `signTx` is also called fire-and-forget from
                // `onSubmit`. Handling the rejection here keeps it from being reported verbatim by
                // Sentry's global unhandled-rejection handler. Only the error name, never its
                // message, is safe to log.
                console.warn(
                    'Stake signing failed',
                    error instanceof Error ? error.name : 'UnknownError',
                );
            } finally {
                setIsLoading(false);
            }
        }
    }, [getValues, composedLevels, dispatch, account.key, clearForm, selectedFee]);

    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const closeConfirmModal = () => {
        setIsConfirmModalOpen(false);
    };

    const onSubmit = () => {
        if (network.networkType === 'cardano') {
            signTx();
        } else {
            setIsConfirmModalOpen(true);
        }
    };

    const hasPendingStake = useSelector(state =>
        selectIsStakingOperationPending(state, account.key),
    );
    const isStakingDisabled = account.availableBalance === '0' || hasPendingStake;

    return {
        ...methods,
        methods,
        onSubmit,
        account,
        network,
        removeDraft,
        formState,
        isDraft,
        register,
        amountLimits,
        onCryptoAmountChange,
        onFiatAmountChange,
        baseCurrencyCode,
        composedLevels,
        hasComposeError,
        retryCompose: () => composeRequest(),
        isComposing,
        stakingLimits,
        setMax,
        setRatioAmount,
        isAmountForWithdrawalWarningShown,
        isLessAmountForWithdrawalWarningShown,
        showAdviceBanner,
        selectedFee,
        feeInfo,
        changeFeeLevel,
        clearForm,
        isConfirmModalOpen,
        closeConfirmModal,
        signTx,
        currentRate,
        isLoading,
        currency,
        setCurrency,
        isStakingDisabled,
    };
};

export const useStakeFormContext = () =>
    useContext(StakeFormContext) ?? throwError('useStakeFormContext used without Context');
