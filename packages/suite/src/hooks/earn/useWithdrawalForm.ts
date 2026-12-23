import { createContext, useContext, useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useDebounce } from 'react-use';

import type { AmountLimitProps } from '@suite/amount';
import {
    formatStakingAmount,
    useApproximateInstantUnstakeAmount,
    useStakingAccountPosition,
    useStakingAmountBounds,
} from '@suite-common/earn-staking';
import { getNetwork } from '@suite-common/wallet-config';
import {
    getSolanaUnstakeAmountBounds,
    getStakingContractAddress,
    selectBaseCurrency,
    selectFiatRatesByFiatRateKey,
    useFormDraft,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import {
    fromBaseCurrencyToCryptoUnit,
    getFiatRateKey,
    isPositiveBalance,
    toFiatCurrency,
} from '@suite-common/wallet-utils';
import { getStakeFormsDefaultValues } from '@trezor/network-ethereum-suite-common';
import { BigNumber, isChanged, throwError } from '@trezor/utils';

import { useSelector } from '#src/hooks/suite/useSelector';
import { CRYPTO_INPUT, FIAT_INPUT, OUTPUT_AMOUNT } from '#src/types/earn/earnFormFields';
import { toStakingFormAmount } from '#src/utils/earn/stakingFormUtils';

import { useRevalidateAmountOnBalanceChange } from './useRevalidateAmountOnBalanceChange';
import { useStakingFormOperation } from './useStakingFormOperation';
import {
    type WithdrawalContextValues as WithdrawalContextValuesBase,
    type WithdrawalFormState,
} from '../../components/earn/forms/StakeFormContext';

type WithdrawalContextValues = WithdrawalContextValuesBase & {
    /** What the position holds to unstake, in the network's main unit. */
    unstakableBalance: string;
    /** A Cardano account with nothing spendable cannot pay the deregistration fee. */
    isCardanoBalanceEmpty: boolean;
    amountLimits: AmountLimitProps;
    approximatedInstantEthAmount?: string | null;
    setRatioAmount: (divisor: number) => void;
    currency?: 'crypto' | 'fiat';
    setCurrency: (currency: 'crypto' | 'fiat') => void;
    canSubmit: boolean;
    isSubmitting: boolean;
    discard: () => void;
};

export const WithdrawalFormContext = createContext<WithdrawalContextValues | null>(null);
WithdrawalFormContext.displayName = 'WithdrawalFormContext';

type UseWithdrawalFormProps = {
    account: Account;
};

export const useWithdrawalForm = ({ account }: UseWithdrawalFormProps): WithdrawalContextValues => {
    const { symbol } = account;
    const network = getNetwork(symbol);
    const isCardano = account.networkType === 'cardano';

    const baseCurrencyCode = useSelector(selectBaseCurrency);
    const currentRate = useSelector(state =>
        selectFiatRatesByFiatRateKey(state, getFiatRateKey(symbol, baseCurrencyCode), 'current'),
    );

    const [currency, setCurrency] = useState<'crypto' | 'fiat' | undefined>(undefined);

    // The form validates against the amount it shows: the staked balance of the position.
    const { descriptor, totals } = useStakingAccountPosition(account.key);
    const productId = descriptor?.id ?? null;

    const unstakableBalance = formatStakingAmount({ amount: totals.staked, networkSymbol: symbol });
    const bounds = useStakingAmountBounds({
        accountKey: account.key,
        productId,
        operation: 'unstake',
    });

    // The staked balance includes the reward balance, which the deregistration withdraws in the
    // same transaction, so the fee check reads the spendable balance alone.
    const isCardanoBalanceEmpty = isCardano && !isPositiveBalance(account.availableBalance);

    const toFiat = (amount: string) => toFiatCurrency({ amount, rate: currentRate?.rate });

    const amountLimits: AmountLimitProps = {
        currency: symbol,
        maxCrypto: unstakableBalance,
        maxFiat: toFiat(unstakableBalance)?.toFixed(2) ?? undefined,
    };

    const stakingContractAddress = getStakingContractAddress(account, 'unstake');
    const defaultValues: WithdrawalFormState = {
        ...getStakeFormsDefaultValues({
            address: stakingContractAddress,
            stakeType: 'unstake',
            amount: unstakableBalance,
        }),
        options: ['broadcast'],
    };

    const { saveDraft, draft, removeDraft } = useFormDraft<WithdrawalFormState>(
        'unstake',
        account.key,
    );
    const isDraft = !!draft;

    const methods = useForm<WithdrawalFormState>({
        mode: 'onChange',
        defaultValues: isDraft ? draft : defaultValues,
    });

    const { register, control, formState, setValue, reset, getValues, clearErrors, trigger } =
        methods;

    const values = useWatch<WithdrawalFormState>({ control });
    const { cryptoInput } = values;

    // The form's own field without an input element.
    useEffect(() => {
        register('outputs');
    }, [register]);

    // A Cardano deregistration frees the whole stake, so its plan takes no amount.
    const unstakeAmount = isCardano ? null : toStakingFormAmount(cryptoInput, symbol);
    const isAmountInBounds =
        unstakeAmount !== null &&
        bounds !== null &&
        new BigNumber(unstakeAmount).gte(bounds.min) &&
        new BigNumber(unstakeAmount).lte(bounds.max);
    // Solana unstakes whole stake accounts or splits one; some amounts fit neither.
    const isUnstakeAmountValid =
        isAmountInBounds &&
        (account.networkType !== 'solana' ||
            getSolanaUnstakeAmountBounds(account, cryptoInput ?? '') === null);

    const approximatedInstantEthAmount = useApproximateInstantUnstakeAmount({
        account,
        amount: isUnstakeAmountValid ? cryptoInput : undefined,
    });

    const {
        composedLevels,
        selectedFee,
        feeInfo,
        changeFeeLevel,
        isComposing,
        hasComposeError,
        retryCompose,
        canSubmit,
        isCustomFeeValid,
        isSubmitting,
        submit,
        discard,
    } = useStakingFormOperation({
        methods,
        account,
        productId,
        operation: 'unstake',
        amount: unstakeAmount,
        isEnabled: isCardano ? !isCardanoBalanceEmpty : isUnstakeAmountValid,
        errorField: currency === 'fiat' ? FIAT_INPUT : CRYPTO_INPUT,
    });

    const hasChangedValues = isChanged(defaultValues, values);

    useEffect(() => {
        if (!hasChangedValues) removeDraft();
    }, [hasChangedValues, removeDraft]);

    // The untouched amount follows the staked balance; a typed one survives a balance change, and
    // the revalidation below checks it against the new balance.
    useEffect(() => {
        if (isDraft) return;

        reset(
            {
                ...getStakeFormsDefaultValues({
                    address: stakingContractAddress,
                    stakeType: 'unstake',
                    amount: unstakableBalance,
                }),
                options: ['broadcast'],
            },
            { keepDirtyValues: true, keepDirty: true },
        );
    }, [reset, isDraft, stakingContractAddress, unstakableBalance]);

    useRevalidateAmountOnBalanceChange({
        stakedBalance: unstakableBalance,
        getValues,
        trigger,
        composeRequest: () => {
            retryCompose();

            return Promise.resolve();
        },
    });

    useDebounce(
        () => {
            if (formState.isDirty && isUnstakeAmountValid && isCustomFeeValid && !isComposing) {
                saveDraft(values as WithdrawalFormState);
            }
        },
        200,
        [saveDraft, values, formState.isDirty, isUnstakeAmountValid, isCustomFeeValid, isComposing],
    );

    const onCryptoAmountChange = (amount: string) => {
        setValue(CRYPTO_INPUT, amount, { shouldDirty: true, shouldValidate: true });
        setValue(OUTPUT_AMOUNT, amount || '', { shouldDirty: true, shouldValidate: true });

        if (currentRate) {
            setValue(FIAT_INPUT, toFiat(amount)?.toFixed(2, BigNumber.ROUND_FLOOR) ?? '', {
                shouldDirty: true,
                shouldValidate: true,
            });
        }
    };

    const onFiatAmountChange = (amount: string) => {
        if (!currentRate) return;

        const cryptoValue =
            fromBaseCurrencyToCryptoUnit({ fiatAmount: amount, rate: currentRate.rate })?.toFixed(
                network.decimals,
            ) ?? '';

        setValue(CRYPTO_INPUT, cryptoValue, { shouldDirty: true, shouldValidate: true });
        setValue(OUTPUT_AMOUNT, cryptoValue, { shouldDirty: true, shouldValidate: true });
    };

    const setRatioAmount = (divisor: number) => {
        clearErrors([FIAT_INPUT, CRYPTO_INPUT]);

        onCryptoAmountChange(
            new BigNumber(unstakableBalance)
                .dividedBy(divisor)
                .decimalPlaces(network.decimals)
                .toString(),
        );
    };

    const clearForm = () => {
        removeDraft();
        reset(defaultValues);
    };

    return {
        ...methods,
        methods,
        account,
        network,
        formState,
        register,
        unstakableBalance,
        isCardanoBalanceEmpty,
        amountLimits,
        onCryptoAmountChange,
        onFiatAmountChange,
        baseCurrencyCode,
        composedLevels,
        hasComposeError,
        retryCompose,
        isComposing,
        selectedFee,
        clearForm,
        signTx: submit,
        canSubmit,
        isSubmitting,
        discard,
        clearErrors,
        setRatioAmount,
        currentRate,
        feeInfo,
        changeFeeLevel,
        approximatedInstantEthAmount,
        currency,
        setCurrency,
    };
};

export const useWithdrawalFormContext = () =>
    useContext(WithdrawalFormContext) ??
    throwError('useWithdrawalFormContext used without Context');
