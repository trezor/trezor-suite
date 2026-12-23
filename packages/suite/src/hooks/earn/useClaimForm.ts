import { useForm } from 'react-hook-form';

import { useStakingAccountPosition } from '@suite-common/earn-staking';
import { getNetwork } from '@suite-common/wallet-config';
import { getStakingContractAddress, selectBaseCurrency } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { getStakeFormsDefaultValues } from '@trezor/network-ethereum-suite-common';

import { useSelector } from '#src/hooks/suite/useSelector';
import { type ClaimContextValues, type ClaimFormState } from '#src/types/earn/claimForm';

import { useStakingFormOperation } from './useStakingFormOperation';

type UseClaimFormProps = {
    account: Account;
};

export const useClaimForm = ({ account }: UseClaimFormProps): ClaimContextValues => {
    const baseCurrencyCode = useSelector(selectBaseCurrency);
    const network = getNetwork(account.symbol);

    // Cardano claims its rewards; Ethereum and Solana withdraw the unstaked principal.
    const { productId, descriptor, position } = useStakingAccountPosition(account.key);
    const operation = descriptor?.operations.includes('claim') ? 'claim' : 'withdraw';

    const isClaimOffered = position?.operations.includes(operation) ?? false;

    const defaultValues: ClaimFormState = {
        ...getStakeFormsDefaultValues({
            address: getStakingContractAddress(account, 'claim'),
            stakeType: 'claim',
        }),
        options: ['broadcast'],
    };

    const methods = useForm<ClaimFormState>({ mode: 'onChange', defaultValues });
    const { formState, reset } = methods;

    const {
        composedLevels,
        selectedFee,
        feeInfo,
        changeFeeLevel,
        isComposing,
        hasComposeError,
        retryCompose,
        canSubmit,
        isSubmitting,
        submit,
        discard,
    } = useStakingFormOperation({
        methods,
        account,
        productId,
        operation,
        // The plan takes what the position holds to claim.
        amount: null,
        isEnabled: isClaimOffered,
    });

    return {
        ...methods,
        methods,
        formState,
        account,
        network,
        baseCurrencyCode,
        productId,
        operation,
        composedLevels,
        hasComposeError,
        retryCompose,
        isComposing,
        selectedFee,
        feeInfo,
        changeFeeLevel,
        clearForm: () => reset(defaultValues),
        signTx: submit,
        canSubmit,
        isSubmitting,
        discard,
    };
};
