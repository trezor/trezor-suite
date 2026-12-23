import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { useStakingAccountPosition } from '@suite-common/earn-staking';
import { toCardanoDrepOptions } from '@suite-common/earn-staking-common';
import { getNetwork } from '@suite-common/wallet-config';
import {
    type VotingDelegationOption,
    areCardanoDrepIdsEqual,
    getCardanoAccountDrepId,
    getStakingContractAddress,
    selectBaseCurrency,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { getStakeFormsDefaultValues } from '@trezor/network-ethereum-suite-common';

import {
    type ChangeDelegateContextValues,
    type ChangeDelegateFormState,
} from '#src/components/earn/forms/ChangeDelegateFormContext';
import { useSelector } from '#src/hooks/suite/useSelector';
import { toCardanoDrepOption, toVotingDelegationOption } from '#src/utils/earn/stakingFormUtils';

import { useStakingFormOperation } from '../earn/useStakingFormOperation';

type UseChangeDelegateFormProps = {
    account: Account;
    /** The drep option of the plan a cancelled signing returns to the form with. */
    drep?: string;
};

export const useChangeDelegateForm = ({
    account,
    drep,
}: UseChangeDelegateFormProps): ChangeDelegateContextValues => {
    const baseCurrencyCode = useSelector(selectBaseCurrency);
    const network = getNetwork(account.symbol);

    const { productId } = useStakingAccountPosition(account.key);

    // The form opens on the vote the key has, which is no change to sign.
    const [votingOption, setVotingOption] = useState<VotingDelegationOption>(() =>
        drep === undefined ? { type: 'current' } : toVotingDelegationOption(drep),
    );

    const drepOption = toCardanoDrepOption(votingOption);
    // A typed id may name the current delegate in a spelling no plan takes.
    const typedDrepId = votingOption.type === 'another_drep' ? votingOption.drepId : null;
    const namedDrepId = drepOption?.kind === 'drep' ? drepOption.drepId : null;
    const isCurrentDelegate = areCardanoDrepIdsEqual(
        typedDrepId ?? namedDrepId,
        getCardanoAccountDrepId(account),
    );
    const voteOptions =
        drepOption?.kind === 'drep' && !isCurrentDelegate ? toCardanoDrepOptions(drepOption) : null;

    const defaultValues: ChangeDelegateFormState = {
        ...getStakeFormsDefaultValues({
            address: getStakingContractAddress(account, 'change-delegate'),
            stakeType: 'change-delegate',
        }),
        options: ['broadcast'],
        setMaxOutputId: undefined,
    };

    const methods = useForm<ChangeDelegateFormState>({ mode: 'onChange', defaultValues });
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
        operation: 'vote',
        amount: null,
        options: voteOptions ?? undefined,
        isEnabled: voteOptions !== null,
    });

    return {
        ...methods,
        methods,
        formState,
        account,
        network,
        baseCurrencyCode,
        productId,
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
        votingOption,
        setVotingOption,
        isCurrentDelegate,
    };
};
