import { mockTronStakingAccount, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { type TronStakingInfo } from '@trezor/blockchain-link-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { getStakedBalance } from './unstakeUtils';

const getAccount = (stakingInfo: Partial<TronStakingInfo>) => {
    const account = mockTronStakingAccount('votedLuganodes');
    const { tronResources } = account.misc;

    if (!tronResources?.stakingInfo) {
        throw new Error('The mocked account has no staking info.');
    }

    return {
        ...account,
        misc: {
            ...account.misc,
            tronResources: {
                ...tronResources,
                stakingInfo: { ...tronResources.stakingInfo, ...stakingInfo },
            },
        },
    };
};

describe('getStakedBalance', () => {
    const account = getAccount({
        stakedBalance: '50000000',
        stakedBalanceEnergy: '30000000',
        stakedBalanceBandwidth: '20000000',
        delegatedBalanceEnergy: '7000000',
        delegatedBalanceBandwidth: '40000000',
    });

    it.each([
        { resourceType: 'energy', expected: '30' },
        { resourceType: 'bandwidth', expected: '20' },
    ] as const)(
        'returns all TRX staked for $resourceType next to the delegated TRX',
        ({ resourceType, expected }) => {
            expect(getStakedBalance(account, resourceType)).toBe(expected);
        },
    );

    it('returns 0 when all TRX of the resource is delegated', () => {
        const delegatedAccount = getAccount({
            stakedBalance: '0',
            stakedBalanceEnergy: '0',
            delegatedBalanceEnergy: '7000000',
        });

        expect(getStakedBalance(delegatedAccount, 'energy')).toBe('0');
    });

    it('returns 0 without staking info', () => {
        expect(getStakedBalance(mockTronStakingAccount('none'), 'energy')).toBe('0');
        expect(
            getStakedBalance(mockWalletAccount({ symbol: asNetworkSymbol('eth') }), 'energy'),
        ).toBe('0');
    });
});
