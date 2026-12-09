import { type TrezorDevice } from '@suite-common/suite-types';
import { testMocks } from '@suite-common/test-utils';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { mockAccountKey, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { DEFAULT_VOTING_OPTION } from './cardano/cardanoStakingConstants';
import { type AccountVotingDelegation } from './cardano/cardanoStakingTypes';
import { stakeInitialState } from './stakingReducer';
import type { StakeRootState } from './stakingReducerTypes';
import {
    selectApy,
    selectCanClaimByAccountKey,
    selectClaimableAmountByAccountKey,
    selectIsStakeConfirmingByAccountKey,
    selectStakeAccount,
    selectStakeVotingDelegation,
    selectStakedBalanceByAccountKey,
    selectTotalStakePendingByAccountKey,
    selectUnstakableBalanceByAccountKey,
    selectVotingDelegationOption,
} from './stakingSelectors';

const ethSymbol = asNetworkSymbol('eth');
const solSymbol = asNetworkSymbol('sol');
const adaSymbol = asNetworkSymbol('ada');

const eth1Key = mockAccountKey({ symbol: ethSymbol, descriptor: 'eth1' });
const sol1Key = mockAccountKey({ symbol: solSymbol, descriptor: 'sol1' });
const etc1Key = mockAccountKey({ descriptor: 'etc1' });
const ada1Key = mockAccountKey({ symbol: adaSymbol, descriptor: 'ada1' });
const nonExistentKey = mockAccountKey({ descriptor: 'nonExistent' });

const ethAccountWithClaimableStake = {
    symbol: 'eth',
    accountLabel: 'ETH Account #1',
    deviceState: 'device@state:1',
    key: eth1Key,
    visible: true,
    networkType: 'ethereum',
    misc: {
        stakingPools: [
            {
                name: 'Everstake',
                contract: '0x456',
                autocompoundBalance: '1000000000000000000',
                claimableAmount: '500000000000000000',
                depositedBalance: '2000000000000000000',
                pendingBalance: '0',
                pendingDepositedBalance: '0',
                restakedReward: '50000000000000000',
                withdrawTotalAmount: '500000000000000000',
            },
        ],
    },
} as unknown as Account;

const ethAccountWithRestakedRewards = mockWalletAccount(
    { symbol: ethSymbol, deviceState: 'device@state:1' },
    {
        misc: {
            stakingPools: [
                {
                    name: 'Everstake',
                    contract: '0x789',
                    autocompoundBalance: '2050000000000000000',
                    claimableAmount: '0',
                    depositedBalance: '2000000000000000000',
                    pendingBalance: '0',
                    pendingDepositedBalance: '0',
                    restakedReward: '50000000000000000',
                    withdrawTotalAmount: '0',
                },
            ],
        },
    },
);

const solAccountWithStaking = {
    symbol: 'sol',
    accountLabel: 'SOL Account #1',
    deviceState: 'device@state:1',
    key: sol1Key,
    visible: true,
    networkType: 'solana',
    misc: {
        solStakingAccounts: [
            {
                status: 'active',
                stake: '1000000000',
                rentExemptReserve: '10',
            },
        ],
        solEpoch: 1,
    },
} as unknown as Account;

type CreateAdaAccountParams = { isActive: boolean; rewards: string };

const createAdaAccount = ({ isActive, rewards }: CreateAdaAccountParams) =>
    ({
        symbol: 'ada',
        accountLabel: 'ADA Account #1',
        deviceState: 'device@state:1',
        key: ada1Key,
        visible: true,
        networkType: 'cardano',
        formattedBalance: '100',
        misc: {
            staking: {
                isActive,
                rewards,
                poolId: 'pool1sysgx87cwxnqy0pqn8g97gdhd0dmre9rw3jvpn2k7apuwa7cgkn',
            },
        },
    }) as unknown as Account;

const etcAccount = {
    symbol: 'etc',
    accountLabel: 'ETC Account #1',
    deviceState: 'device@state:1',
    key: etc1Key,
    visible: true,
    networkType: 'ethereum',
} as unknown as Account;

const getTestState = (
    accounts: Account[],
    transactions: Record<AccountKey, WalletAccountTransaction[]> = {},
) =>
    ({
        wallet: {
            accounts,
            transactions: {
                transactions,
                phishing: {},
                fetchStatusDetail: {},
            },
            stake: {
                data: {
                    error: null,
                    isLoading: false,
                    lastSuccessAt: null,
                    data: {
                        eth: {
                            stats: {
                                apy: 3.08,
                                nextRewardPayout: 5,
                            },
                            validators: {},
                        },
                        sol: {
                            stats: {
                                apy: 6.24,
                            },
                        },
                        ada: {
                            pools: [
                                {
                                    apy: 2.4,
                                    saturation: 80.77,
                                    id: 'pool1sysgx87cwxnqy0pqn8g97gdhd0dmre9rw3jvpn2k7apuwa7cgkn',
                                },
                                {
                                    apy: 2.06,
                                    saturation: 76.42,
                                    id: 'pool1n0uxgs5qfk5n9xl7qvq9jt8zuu02cntrsjnjayjlqtejyffnemj',
                                },
                                {
                                    apy: 1.96,
                                    saturation: 62.64,
                                    id: 'pool13rt3ngkek4l876980ect869cu978d36dcyh22ts4nwuf7ncq02u',
                                },
                            ],
                        },
                    },
                },
            },
        },
        device: {
            devices: [
                {
                    state: 'device@state:1',
                    connected: true,
                    available: true,
                } as unknown as TrezorDevice,
            ],
            selectedDevice: {
                state: 'device@state:1',
            } as unknown as TrezorDevice,
            buttonRequestsByPath: {},
        },
    }) satisfies StakeRootState;

describe('selectClaimableAmountByAccountKey', () => {
    it('should return claimable amount for ETH account with claimable stake', () => {
        const testState = getTestState([ethAccountWithClaimableStake]);

        const result = selectClaimableAmountByAccountKey(testState as any, eth1Key);

        expect(result).toBe('0.5');
    });

    it('should return "0" for SOL account without claimable stake', () => {
        const testState = getTestState([solAccountWithStaking]);

        const result = selectClaimableAmountByAccountKey(testState as any, sol1Key);

        expect(result).toBe('0');
    });

    it('should return "0" for unsupported network', () => {
        const testState = getTestState([etcAccount]);

        const result = selectClaimableAmountByAccountKey(testState as any, etc1Key);

        expect(result).toBe('0');
    });

    it('should return "0" for non-existent account', () => {
        const testState = getTestState([ethAccountWithClaimableStake]);

        const result = selectClaimableAmountByAccountKey(testState as any, nonExistentKey);

        expect(result).toBe('0');
    });
});

describe('selectCanClaimByAccountKey', () => {
    it('should return true for ETH account with claimable stake', () => {
        const testState = getTestState([ethAccountWithClaimableStake]);

        const result = selectCanClaimByAccountKey(testState as any, eth1Key);

        expect(result).toBe(true);
    });

    it('should return false for SOL account without claimable stake', () => {
        const testState = getTestState([solAccountWithStaking]);

        const result = selectCanClaimByAccountKey(testState as any, sol1Key);

        expect(result).toBe(false);
    });

    it('should return false for unsupported network', () => {
        const testState = getTestState([etcAccount]);

        const result = selectCanClaimByAccountKey(testState as any, etc1Key);

        expect(result).toBe(false);
    });

    it('should return false for non-existent account', () => {
        const testState = getTestState([ethAccountWithClaimableStake]);

        const result = selectCanClaimByAccountKey(testState as any, nonExistentKey);

        expect(result).toBe(false);
    });
});

describe('selectApy', () => {
    it('should return ETH APY by accountKey', () => {
        const testState = getTestState([ethAccountWithClaimableStake]);

        const result = selectApy(testState as any, { accountKey: eth1Key });

        expect(result).toBe(3.08);
    });

    it('should return ETH APY by networkSymbol', () => {
        const testState = getTestState([]);

        const result = selectApy(testState as any, { networkSymbol: ethSymbol });

        expect(result).toBe(3.08);
    });

    it('should return SOL APY by accountKey', () => {
        const testState = getTestState([solAccountWithStaking]);

        const result = selectApy(testState as any, { accountKey: sol1Key });

        expect(result).toBe(6.24);
    });

    it('should return SOL APY by networkSymbol', () => {
        const testState = getTestState([]);

        const result = selectApy(testState as any, { networkSymbol: solSymbol });

        expect(result).toBe(6.24);
    });

    it('should return best pool APY for ADA by networkSymbol', () => {
        const testState = getTestState([]);

        const result = selectApy(testState as any, { networkSymbol: adaSymbol });

        expect(result).toBe(1.96);
    });

    it('should return matched pool APY for ADA account with known poolId', () => {
        const adaAccount = {
            symbol: 'ada',
            accountLabel: 'ADA Account #1',
            deviceState: 'device@state:1',
            key: ada1Key,
            visible: true,
            networkType: 'cardano',
            misc: {
                staking: {
                    poolId: 'pool1sysgx87cwxnqy0pqn8g97gdhd0dmre9rw3jvpn2k7apuwa7cgkn',
                },
            },
        } as unknown as Account;
        const testState = getTestState([adaAccount]);

        const result = selectApy(testState as any, { accountKey: ada1Key });

        expect(result).toBe(2.4);
    });

    it('should return null for ADA account staked outside known pools', () => {
        const adaAccount = {
            symbol: 'ada',
            accountLabel: 'ADA Account #1',
            deviceState: 'device@state:1',
            key: ada1Key,
            visible: true,
            networkType: 'cardano',
            misc: {
                staking: {
                    poolId: 'unknown-pool-id',
                },
            },
        } as unknown as Account;
        const testState = getTestState([adaAccount]);

        const result = selectApy(testState as any, { accountKey: ada1Key });

        expect(result).toBeNull();
    });

    it('should return null when neither accountKey nor networkSymbol is provided', () => {
        const testState = getTestState([]);

        const result = selectApy(testState as any, {});

        expect(result).toBeNull();
    });

    it('should return null for non-existent accountKey', () => {
        const testState = getTestState([ethAccountWithClaimableStake]);

        const result = selectApy(testState as any, {
            accountKey: nonExistentKey,
        });

        expect(result).toBeNull();
    });

    it('should return null for unsupported network', () => {
        const testState = getTestState([etcAccount]);

        const result = selectApy(testState as any, { accountKey: etc1Key });

        expect(result).toBeNull();
    });
});

describe('selectStakedBalanceByAccountKey', () => {
    it('should return the whole balance for a delegated ADA account', () => {
        const testState = getTestState([createAdaAccount({ isActive: true, rewards: '0' })]);

        const result = selectStakedBalanceByAccountKey(testState as any, ada1Key);

        expect(result).toBe('100');
    });

    it('should return "0" for an ADA account without a delegation', () => {
        const testState = getTestState([createAdaAccount({ isActive: false, rewards: '0' })]);

        const result = selectStakedBalanceByAccountKey(testState as any, ada1Key);

        expect(result).toBe('0');
    });
});

describe('selectUnstakableBalanceByAccountKey', () => {
    it('should include restaked rewards for an ETH account', () => {
        const testState = getTestState([ethAccountWithRestakedRewards]);

        const result = selectUnstakableBalanceByAccountKey(
            testState,
            ethAccountWithRestakedRewards.key,
        );

        expect(result).toBe('2.05');
    });

    it('should return the staked balance for a SOL account', () => {
        const testState = getTestState([solAccountWithStaking]);

        const result = selectUnstakableBalanceByAccountKey(testState, sol1Key);

        expect(result).toBe('1');
    });

    it('should return the whole balance for a delegated ADA account', () => {
        const testState = getTestState([createAdaAccount({ isActive: true, rewards: '0' })]);

        const result = selectUnstakableBalanceByAccountKey(testState, ada1Key);

        expect(result).toBe('100');
    });

    it('should return "0" for unsupported network', () => {
        const testState = getTestState([etcAccount]);

        const result = selectUnstakableBalanceByAccountKey(testState, etc1Key);

        expect(result).toBe('0');
    });

    it('should return "0" for non-existent account', () => {
        const testState = getTestState([ethAccountWithRestakedRewards]);

        const result = selectUnstakableBalanceByAccountKey(testState, nonExistentKey);

        expect(result).toBe('0');
    });
});

describe('selectTotalStakePendingByAccountKey', () => {
    it('should return "0" for a delegated ADA account, which stakes the whole balance at once', () => {
        const testState = getTestState([createAdaAccount({ isActive: true, rewards: '0' })]);

        const result = selectTotalStakePendingByAccountKey(testState as any, ada1Key);

        expect(result).toBe('0');
    });
});

describe('selectVotingDelegationOption', () => {
    const accountKey = 'descriptor-a-ada-session' as AccountKey;
    const otherAccountKey = 'descriptor-b-ada-session' as AccountKey;
    const anotherDrep: AccountVotingDelegation['option'] = {
        type: 'another_drep',
        drepId: 'drep1abc',
    };

    const createState = (votingDelegation?: AccountVotingDelegation): StakeRootState => ({
        device: { devices: [], buttonRequestsByPath: {} },
        wallet: {
            stake: { ...stakeInitialState, votingDelegation },
            accounts: [],
            transactions: {
                transactions: {},
                phishing: {},
                fetchStatusDetail: {},
            },
        },
    });

    // `toBe` throughout: components read this through `useSelector`, so both branches have to return
    // a reference that only changes when the selection does.
    it('falls back to Everstake when no option was confirmed', () => {
        expect(selectVotingDelegationOption(createState(), accountKey)).toBe(DEFAULT_VOTING_OPTION);
    });

    it('returns the option confirmed for the queried account', () => {
        const state = createState({ accountKey, option: anotherDrep });

        expect(selectVotingDelegationOption(state, accountKey)).toBe(anotherDrep);
    });

    it('falls back to Everstake when the option belongs to another account', () => {
        const state = createState({ accountKey: otherAccountKey, option: anotherDrep });

        expect(selectVotingDelegationOption(state, accountKey)).toBe(DEFAULT_VOTING_OPTION);
    });
});

describe('selectStakeVotingDelegation', () => {
    it('returns the confirmed selection as stored, for prepareTxPlan to accept or reject', () => {
        const votingDelegation: AccountVotingDelegation = {
            accountKey: 'descriptor-a-ada-session' as AccountKey,
            option: { type: 'current' },
        };
        const state: StakeRootState = {
            device: { devices: [], buttonRequestsByPath: {} },
            wallet: {
                stake: { ...stakeInitialState, votingDelegation },
                accounts: [],
                transactions: { transactions: {}, phishing: {}, fetchStatusDetail: {} },
            },
        };

        expect(selectStakeVotingDelegation(state)).toBe(votingDelegation);
    });

    it('returns undefined when nothing was confirmed', () => {
        const state: StakeRootState = {
            device: { devices: [], buttonRequestsByPath: {} },
            wallet: {
                stake: stakeInitialState,
                accounts: [],
                transactions: { transactions: {}, phishing: {}, fetchStatusDetail: {} },
            },
        };

        expect(selectStakeVotingDelegation(state)).toBeUndefined();
    });
});

describe('selectStakeAccount', () => {
    const adaAccount = createAdaAccount({ isActive: true, rewards: '0' });

    const getStateInReview = (accountKey?: AccountKey): StakeRootState => ({
        device: { devices: [], buttonRequestsByPath: {} },
        wallet: {
            stake: { ...stakeInitialState, accountKey },
            accounts: [adaAccount, etcAccount],
            transactions: { transactions: {}, phishing: {}, fetchStatusDetail: {} },
        },
    });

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

describe('selectIsStakeConfirmingByAccountKey', () => {
    const solanaStakeTransaction = (blockHeight?: number) =>
        testMocks.getWalletTransaction({
            txid: 'sol-stake',
            symbol: solSymbol,
            blockHeight,
            solanaSpecific: {
                status: blockHeight ? 'confirmed' : 'pending',
                stakeOperation: { type: 'stake', amount: '1' },
            },
        });

    it('should return true for a SOL account whose stake is broadcast but not yet confirmed', () => {
        const testState = getTestState([solAccountWithStaking], {
            [sol1Key]: [solanaStakeTransaction()],
        });

        expect(selectIsStakeConfirmingByAccountKey(testState, sol1Key)).toBe(true);
    });

    it('should return false for a SOL account once the stake is confirmed', () => {
        const testState = getTestState([solAccountWithStaking], {
            [sol1Key]: [solanaStakeTransaction(100)],
        });

        expect(selectIsStakeConfirmingByAccountKey(testState, sol1Key)).toBe(false);
    });
});
