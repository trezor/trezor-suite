import { createContext, useContext, useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useDebounce } from 'react-use';

import type { AmountLimitProps } from '@suite/amount';
import {
    formatStakingAmount,
    selectIsStakingOperationPending,
    selectStakeableStakingProductDescriptorBySymbol,
    useStakingAmountBounds,
} from '@suite-common/earn-staking';
import { type StakingAmount, toCardanoDrepOptions } from '@suite-common/earn-staking-common';
import { type StakeModalFlow } from '@suite-common/suite-types/src/staking';
import { getNetwork } from '@suite-common/wallet-config';
import {
    getStakingContractAddress,
    selectBaseCurrency,
    selectFiatRatesByFiatRateKey,
    useFormDraft,
} from '@suite-common/wallet-core';
import { type Account, type StakeFormState } from '@suite-common/wallet-types';
import {
    fromBaseCurrencyToCryptoUnit,
    getFiatRateKey,
    toFiatCurrency,
} from '@suite-common/wallet-utils';
import { getStakeFormsDefaultValues } from '@trezor/network-ethereum-suite-common';
import { isChanged, throwError } from '@trezor/utils';
import { BigNumber } from '@trezor/utils/src/bigNumber';

import { useSelector } from '#src/hooks/suite/useSelector';
import { CRYPTO_INPUT, FIAT_INPUT, OUTPUT_AMOUNT } from '#src/types/earn/earnFormFields';
import {
    getInitialStakeVotingOption,
    toCardanoDrepOption,
    toStakingFormAmount,
    toStakingFormLimits,
    toVotingDelegationOption,
} from '#src/utils/earn/stakingFormUtils';

import { useStakingFormOperation } from './useStakingFormOperation';
import { type StakeContextValues } from '../../components/earn/forms/StakeFormContext';

export const StakeFormContext = createContext<StakeContextValues | null>(null);
StakeFormContext.displayName = 'StakeFormContext';

type UseStakeFormProps = {
    account: Account;
    /** The flow the form was opened in, which a cancelled or failed signing returns to. */
    flow: StakeModalFlow;
    /** The drep option of the plan a cancelled signing returns to the form with. */
    drep?: string;
};

export const useStakeForm = ({ account, flow, drep }: UseStakeFormProps): StakeContextValues => {
    const { symbol } = account;
    const network = getNetwork(symbol);
    const isCardano = account.networkType === 'cardano';

    const baseCurrencyCode = useSelector(selectBaseCurrency);

    const descriptor = useSelector(state =>
        selectStakeableStakingProductDescriptorBySymbol(state, symbol),
    );
    const productId = descriptor?.id ?? null;
    const stakingLimits =
        descriptor === null ? null : toStakingFormLimits(descriptor.limits, symbol);

    const currentRate = useSelector(state =>
        selectFiatRatesByFiatRateKey(state, getFiatRateKey(symbol, baseCurrencyCode), 'current'),
    );
    const hasPendingStake = useSelector(state =>
        selectIsStakingOperationPending(state, account.key),
    );

    const [currency, setCurrency] = useState<'crypto' | 'fiat' | undefined>(undefined);
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [votingOption, setVotingOption] = useState(() =>
        drep === undefined ? getInitialStakeVotingOption(account) : toVotingDelegationOption(drep),
    );

    const bounds = useStakingAmountBounds({
        accountKey: account.key,
        productId,
        operation: 'stake',
    });

    const stakingContractAddress = getStakingContractAddress(account, 'stake');
    const defaultValues: StakeFormState = {
        ...getStakeFormsDefaultValues({ address: stakingContractAddress, stakeType: 'stake' }),
        options: ['broadcast'],
        setMaxOutputId: undefined,
    };

    const { saveDraft, draft, removeDraft } = useFormDraft<StakeFormState>('stake', account.key);
    const isDraft = !!draft;

    const methods = useForm<StakeFormState>({
        mode: 'onChange',
        defaultValues: isDraft ? draft : defaultValues,
    });

    const { register, control, formState, setValue, reset, clearErrors } = methods;

    const values = useWatch<StakeFormState>({ control });
    const { cryptoInput, setMaxOutputId } = values;

    // The form's own fields without an input element.
    useEffect(() => {
        register('outputs');
        register('setMaxOutputId');
    }, [register]);

    const stakeAmount = isCardano ? null : toStakingFormAmount(cryptoInput, symbol);
    const isAmountInBounds =
        stakeAmount !== null &&
        bounds !== null &&
        new BigNumber(stakeAmount).gte(bounds.min) &&
        new BigNumber(stakeAmount).lte(bounds.max);

    const drepOption = isCardano ? toCardanoDrepOption(votingOption) : null;
    const isStakingDisabled = account.availableBalance === '0' || hasPendingStake;

    const {
        composedLevels,
        selectedFee,
        feeInfo,
        changeFeeLevel,
        isComposing,
        hasComposeError,
        retryCompose,
        selectedLevelFee,
        selectedLevelMax,
        canSubmit,
        isCustomFeeValid,
        isSubmitting,
        submit,
        cancelSigning,
        discard,
    } = useStakingFormOperation({
        methods,
        account,
        productId,
        operation: 'stake',
        stakeFlow: flow,
        amount: stakeAmount,
        options: drepOption === null ? undefined : toCardanoDrepOptions(drepOption),
        isEnabled: isCardano ? drepOption !== null && !isStakingDisabled : isAmountInBounds,
        errorField: currency === 'fiat' ? FIAT_INPUT : CRYPTO_INPUT,
    });

    const hasChangedValues = isChanged(defaultValues, values);

    useEffect(() => {
        if (!hasChangedValues) removeDraft();
    }, [hasChangedValues, removeDraft]);

    useDebounce(
        () => {
            if (formState.isDirty && isAmountInBounds && isCustomFeeValid && !isComposing) {
                saveDraft(values as StakeFormState);
            }
        },
        200,
        [saveDraft, values, formState.isDirty, isAmountInBounds, isCustomFeeValid, isComposing],
    );

    const toFormAmount = (amount: StakingAmount) =>
        formatStakingAmount({ amount, networkSymbol: symbol });
    const toFiat = (amount: string) => toFiatCurrency({ amount, rate: currentRate?.rate });

    const minCrypto = stakingLimits?.MIN_AMOUNT_FOR_STAKING.toFixed();
    const maxCrypto = bounds === null ? undefined : toFormAmount(bounds.max);

    const amountLimits: AmountLimitProps | undefined =
        minCrypto === undefined || maxCrypto === undefined
            ? undefined
            : {
                  currency: symbol,
                  minCrypto,
                  maxCrypto,
                  minFiat: toFiat(minCrypto)?.toFixed(2, BigNumber.ROUND_CEIL) ?? undefined,
                  maxFiat: toFiat(maxCrypto)?.toFixed(2) ?? undefined,
              };

    const balance = new BigNumber(account.formattedBalance || '0');
    const typedAmount = new BigNumber(cryptoInput || '0');
    const composedFee = new BigNumber(
        selectedLevelFee === null ? '0' : toFormAmount(selectedLevelFee),
    );
    const balanceMinusFee = balance.minus(composedFee);
    const leftInBalance = balance.minus(typedAmount);
    const isMax = setMaxOutputId != undefined;

    const showAdviceBanner =
        stakingLimits !== null &&
        typedAmount.gt(balanceMinusFee.minus(stakingLimits.MIN_FOR_WITHDRAWALS)) &&
        typedAmount.lt(balanceMinusFee) &&
        typedAmount.gte(stakingLimits.MIN_AMOUNT_FOR_STAKING);

    const isAmountForWithdrawalWarningShown =
        isMax && stakingLimits !== null && leftInBalance.gte(stakingLimits.MIN_FOR_WITHDRAWALS);
    const isLessAmountForWithdrawalWarningShown =
        isMax && stakingLimits !== null && leftInBalance.lt(stakingLimits.MIN_FOR_WITHDRAWALS);

    const setCryptoAmount = (amount: string) => {
        setValue(CRYPTO_INPUT, amount, { shouldDirty: true, shouldValidate: true });
        setValue(OUTPUT_AMOUNT, amount, { shouldDirty: true });

        if (currentRate) {
            setValue(FIAT_INPUT, toFiat(amount)?.toFixed(2) ?? '', { shouldValidate: true });
        }
    };

    const onCryptoAmountChange = (amount: string) => {
        setValue('setMaxOutputId', undefined, { shouldDirty: true });
        setValue(OUTPUT_AMOUNT, amount || '', { shouldDirty: true });

        if (currentRate) {
            setValue(FIAT_INPUT, toFiat(amount)?.toFixed(2) ?? '', { shouldValidate: true });
        }
    };

    const onFiatAmountChange = (amount: string) => {
        setValue('setMaxOutputId', undefined, { shouldDirty: true });

        if (!currentRate) return;

        const cryptoValue =
            fromBaseCurrencyToCryptoUnit({ fiatAmount: amount, rate: currentRate.rate })?.toFixed(
                network.decimals,
            ) ?? '';

        setValue(CRYPTO_INPUT, cryptoValue, { shouldDirty: true, shouldValidate: true });
        setValue(OUTPUT_AMOUNT, cryptoValue, { shouldDirty: true });
    };

    const setRatioAmount = (divisor: number) => {
        setValue('setMaxOutputId', undefined, { shouldDirty: true });
        clearErrors([FIAT_INPUT, CRYPTO_INPUT]);

        setCryptoAmount(balance.dividedBy(divisor).decimalPlaces(network.decimals).toString());
    };

    const setMax = () => {
        if (maxCrypto === undefined) return;

        setValue('setMaxOutputId', 0, { shouldDirty: true });
        clearErrors([FIAT_INPUT, CRYPTO_INPUT]);

        setCryptoAmount(maxCrypto);
    };

    // On Max the amount follows what the selected level leaves to stake once its fee is paid.
    const maxAfterFee = isMax && selectedLevelMax !== null ? toFormAmount(selectedLevelMax) : null;

    useEffect(() => {
        if (maxAfterFee === null || maxAfterFee === cryptoInput) return;

        setValue(CRYPTO_INPUT, maxAfterFee, { shouldDirty: true, shouldValidate: true });
        setValue(OUTPUT_AMOUNT, maxAfterFee, { shouldDirty: true });
        setValue(
            FIAT_INPUT,
            toFiatCurrency({ amount: maxAfterFee, rate: currentRate?.rate })?.toFixed(2) ?? '',
            { shouldDirty: true, shouldValidate: true },
        );
    }, [maxAfterFee, cryptoInput, currentRate?.rate, setValue]);

    const clearForm = () => {
        removeDraft();
        reset(defaultValues);
    };

    // Backing out of the confirmation also gives up a signing it started and the device was not
    // asked for yet.
    const closeConfirmModal = () => {
        cancelSigning();
        setIsConfirmModalOpen(false);
    };

    const onSubmit = () => {
        if (isCardano) {
            submit();
        } else {
            setIsConfirmModalOpen(true);
        }
    };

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
        retryCompose,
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
        signTx: submit,
        canSubmit,
        discard,
        votingOption,
        setVotingOption,
        currentRate,
        isLoading: isSubmitting,
        currency,
        setCurrency,
        isStakingDisabled,
    };
};

export const useStakeFormContext = () =>
    useContext(StakeFormContext) ?? throwError('useStakeFormContext used without Context');
