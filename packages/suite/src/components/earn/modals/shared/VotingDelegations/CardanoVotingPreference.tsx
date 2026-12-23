import { AssetSymbol } from '@suite/assets';
import { Translation } from '@suite/intl';
import {
    type VotingDelegationOption,
    hasCardanoLiveVoteDelegation,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';

import { getInitialStakeVotingOption } from '#src/utils/earn/stakingFormUtils';

import {
    BASE_VOTING_PREFERENCE_OPTIONS,
    VotingPreferenceCard,
    type VotingPreferenceOption,
} from './VotingPreferenceCard';

const KEEP_CURRENT_OPTION: VotingPreferenceOption = {
    type: 'current',
    label: 'TR_STAKING_KEEP_CURRENT_DELEGATION',
};

type CardanoVotingPreferenceProps = {
    account: Account;
    value: VotingDelegationOption;
    onChange: (option: VotingDelegationOption) => void;
};

export const CardanoVotingPreference = ({
    account,
    value,
    onChange,
}: CardanoVotingPreferenceProps) => {
    if (account.networkType !== 'cardano') return null;

    const defaultType = getInitialStakeVotingOption(account).type;
    const availableOptions = hasCardanoLiveVoteDelegation(account)
        ? [KEEP_CURRENT_OPTION, ...BASE_VOTING_PREFERENCE_OPTIONS]
        : BASE_VOTING_PREFERENCE_OPTIONS;
    const options: VotingPreferenceOption[] = availableOptions.map(option =>
        option.type === defaultType
            ? { ...option, badge: { label: 'TR_DEFAULT', intent: 'brand' } }
            : option,
    );

    return (
        <VotingPreferenceCard
            account={account}
            heading={
                <Translation
                    id="TR_STAKING_WHO_VOTES_WITH_YOUR_FUNDS"
                    values={{ displaySymbol: <AssetSymbol networkSymbol={account.symbol} /> }}
                />
            }
            description={<Translation id="TR_STAKING_VOTING_PREFERENCE_DESCRIPTION" />}
            options={options}
            value={value}
            onChange={onChange}
        />
    );
};
