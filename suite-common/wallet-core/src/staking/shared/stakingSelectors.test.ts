import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { mockAccountKey } from '@suite-common/wallet-types/mocks';

import { DEFAULT_VOTING_OPTION } from '../cardano/cardanoStakingConstants';
import { type AccountVotingDelegation } from '../cardano/cardanoStakingTypes';
import { stakeInitialState } from '../stakingReducer';
import type { StakeRootState, StakeState } from '../stakingReducerTypes';
import {
    selectStakeAccount,
    selectStakeVotingDelegation,
    selectVotingDelegationOption,
} from './stakingSelectors';

const ada1Key = mockAccountKey({ descriptor: 'ada1' });
const etc1Key = mockAccountKey({ descriptor: 'etc1' });
const nonExistentKey = mockAccountKey({ descriptor: 'nonExistent' });

const adaAccount = {
    symbol: 'ada',
    accountLabel: 'ADA Account #1',
    deviceState: 'device@state:1',
    key: ada1Key,
    visible: true,
    networkType: 'cardano',
    formattedBalance: '100',
    misc: {
        staking: {
            isActive: true,
            rewards: '0',
            poolId: 'pool1sysgx87cwxnqy0pqn8g97gdhd0dmre9rw3jvpn2k7apuwa7cgkn',
        },
    },
} as unknown as Account;

const etcAccount = {
    symbol: 'etc',
    accountLabel: 'ETC Account #1',
    deviceState: 'device@state:1',
    key: etc1Key,
    visible: true,
    networkType: 'ethereum',
} as unknown as Account;

const createState = (stake: Partial<StakeState>, accounts: Account[] = []): StakeRootState => ({
    device: { devices: [], buttonRequestsByPath: {} },
    wallet: {
        stake: { ...stakeInitialState, ...stake },
        accounts,
        transactions: { transactions: {}, phishing: {}, fetchStatusDetail: {} },
    },
});

describe('selectVotingDelegationOption', () => {
    const accountKey = 'descriptor-a-ada-session' as AccountKey;
    const otherAccountKey = 'descriptor-b-ada-session' as AccountKey;
    const anotherDrep: AccountVotingDelegation['option'] = {
        type: 'another_drep',
        drepId: 'drep1abc',
    };

    // `toBe` throughout: components read this through `useSelector`, so both branches have to return
    // a reference that only changes when the selection does.
    it('falls back to abstaining when no option was confirmed', () => {
        expect(selectVotingDelegationOption(createState({}), accountKey)).toBe(
            DEFAULT_VOTING_OPTION,
        );
    });

    it('returns the option confirmed for the queried account', () => {
        const state = createState({ votingDelegation: { accountKey, option: anotherDrep } });

        expect(selectVotingDelegationOption(state, accountKey)).toBe(anotherDrep);
    });

    it('falls back to abstaining when the option belongs to another account', () => {
        const state = createState({
            votingDelegation: { accountKey: otherAccountKey, option: anotherDrep },
        });

        expect(selectVotingDelegationOption(state, accountKey)).toBe(DEFAULT_VOTING_OPTION);
    });
});

describe('selectStakeVotingDelegation', () => {
    it('returns the confirmed selection as stored, for prepareTxPlan to accept or reject', () => {
        const votingDelegation: AccountVotingDelegation = {
            accountKey: 'descriptor-a-ada-session' as AccountKey,
            option: { type: 'current' },
        };

        expect(selectStakeVotingDelegation(createState({ votingDelegation }))).toBe(
            votingDelegation,
        );
    });

    it('returns undefined when nothing was confirmed', () => {
        expect(selectStakeVotingDelegation(createState({}))).toBeUndefined();
    });
});

describe('selectStakeAccount', () => {
    const getStateInReview = (accountKey?: AccountKey) =>
        createState({ accountKey }, [adaAccount, etcAccount]);

    it('returns the account the transaction in review was composed for', () => {
        expect(selectStakeAccount(getStateInReview(ada1Key))).toBe(adaAccount);
    });

    it('returns undefined when no transaction is in review', () => {
        expect(selectStakeAccount(getStateInReview())).toBeUndefined();
    });

    it('returns undefined when the account is no longer known', () => {
        expect(selectStakeAccount(getStateInReview(nonExistentKey))).toBeUndefined();
    });
});
