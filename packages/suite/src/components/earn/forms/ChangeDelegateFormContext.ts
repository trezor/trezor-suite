import type { FormState as ReactHookFormState, UseFormReturn } from 'react-hook-form';

import { type VotingDelegationOption } from '@suite-common/wallet-core';
import { type StakeFormState } from '@suite-common/wallet-types';

import { type BaseStakeContextValues } from './StakeFormContext';

export type ChangeDelegateFormState = StakeFormState;

export type ChangeDelegateContextValues = UseFormReturn<ChangeDelegateFormState> &
    BaseStakeContextValues & {
        methods: UseFormReturn<ChangeDelegateFormState>;
        formState: ReactHookFormState<StakeFormState>;
        votingOption: VotingDelegationOption;
        setVotingOption: (option: VotingDelegationOption) => void;
        isCurrentDelegate: boolean;
    };
