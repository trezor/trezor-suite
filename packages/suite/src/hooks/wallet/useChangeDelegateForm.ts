import { createContext, useCallback, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';

import {
    getStakingContractAddress,
    selectBaseCurrency,
    selectRawNetworkFeeInfo,
    selectVotingDelegationOption,
} from '@suite-common/wallet-core';
import { type SelectedAccountLoaded } from '@suite-common/wallet-types';
import { getConvertedOrDefaultFeeInfo } from '@suite-common/wallet-utils';
import { useServices } from '@trezor/dependency-injection';
import { getStakeFormsDefaultValues } from '@trezor/network-ethereum-suite-common';
import { useCurrentRef } from '@trezor/react-utils';
import { injectDispatch } from '@trezor/redux-utils';

import { signTransactionThunk } from '#src/actions/wallet/stakeActions';
import { type ChangeDelegateFormState } from '#src/components/earn/forms/ChangeDelegateFormContext';
import { useSelector } from '#src/hooks/suite/useSelector';
import { CRYPTO_INPUT } from '#src/types/earn/earnFormFields';

import { useFees } from './form/useFees';
import { useStakeCompose } from './form/useStakeCompose';
import { type ChangeDelegateContextValues } from '../../components/earn/forms/ChangeDelegateFormContext';

export const ChangeDelegateFormContext = createContext<ChangeDelegateContextValues | null>(null);
ChangeDelegateFormContext.displayName = 'ChangeDelegateFormContext';

type UseChangeDelegateFormsProps = {
    selectedAccount: SelectedAccountLoaded;
};

export const useChangeDelegateForm = ({
    selectedAccount,
}: UseChangeDelegateFormsProps): ChangeDelegateContextValues => {
    const { dispatch } = useServices(injectDispatch);

    const { account, network } = selectedAccount;

    const baseCurrencyCode = useSelector(selectBaseCurrency);
    const rawFeeInfo = useSelector(state => selectRawNetworkFeeInfo(state, account.symbol));
    const selectedVotingDelegation = useSelector(state =>
        selectVotingDelegationOption(state, account.key),
    );

    const feeInfo = getConvertedOrDefaultFeeInfo({
        networkType: account.networkType,
        feeInfo: rawFeeInfo,
    });

    const defaultValues = useMemo(() => {
        const stakingContractAddress = getStakingContractAddress(account, 'change-delegate');

        return {
            ...getStakeFormsDefaultValues({
                address: stakingContractAddress,
                stakeType: 'change-delegate',
            }),
        } as ChangeDelegateFormState;
    }, [account]);

    const state = useMemo(
        () => ({
            account,
            network,
            feeInfo,
            formValues: defaultValues,
        }),
        [account, network, feeInfo, defaultValues],
    );

    const methods = useForm<ChangeDelegateFormState>({
        mode: 'onChange',
        defaultValues,
    });

    const { register, formState, reset, getValues, clearErrors } = methods;

    // react-hook-form reset, set default values
    useEffect(() => {
        if (defaultValues) {
            reset(defaultValues);
        }
    }, [reset, defaultValues]);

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

    const composeRequestRef = useCurrentRef(composeRequest);

    useEffect(() => {
        composeRequestRef.current();
    }, [composeRequestRef, selectedVotingDelegation]);

    const { changeFeeLevel, selectedFee: _selectedFee } = useFees({
        defaultValue: 'normal',
        feeInfo,
        onChange: onFeeLevelChange,
        composeRequest,
        ...methods,
        formState,
    });
    const selectedFee = _selectedFee ?? 'normal';

    const clearForm = useCallback(async () => {
        reset(defaultValues);
        await composeRequest(CRYPTO_INPUT);
    }, [composeRequest, defaultValues, reset]);

    // get response from TransactionReviewModal
    const signTx = useCallback(async () => {
        const values = getValues();
        const composedTx = composedLevels ? composedLevels[selectedFee] : undefined;

        if (composedTx?.type === 'final') {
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
        }
    }, [getValues, composedLevels, dispatch, account.key, clearForm, selectedFee]);

    return {
        ...methods,
        methods,
        account,
        network,
        formState,
        register,
        baseCurrencyCode,
        composedLevels,
        hasComposeError,
        retryCompose: () => composeRequest(),
        isComposing,
        selectedFee,
        clearForm,
        signTx,
        clearErrors,
        feeInfo,
        changeFeeLevel,
    };
};
