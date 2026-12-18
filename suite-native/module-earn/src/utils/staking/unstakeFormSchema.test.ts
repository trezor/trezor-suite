import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { mock } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { StakeState } from '@trezor/network-solana/constants';

import { type UnstakeFormContext, unstakeFormValidationSchema } from './unstakeFormSchema';

const translate = mock<UnstakeFormContext['translate']>(id => id);
const ethAccount = mockWalletAccount({ symbol: asNetworkSymbol('eth') });
const solAccount = mockWalletAccount(
    { symbol: asNetworkSymbol('sol') },
    {
        misc: {
            solStakingAccounts: ['2000000000', '1420000000'].map(stake => ({
                status: StakeState.Active,
                stake,
                rentExemptReserve: '2282880',
            })),
        },
    },
);

const validate = (amount: string, context: Omit<UnstakeFormContext, 'translate'>) =>
    unstakeFormValidationSchema.validate(
        { amount, fiat: '' },
        { context: { translate, ...context } },
    );

describe('unstakeFormValidationSchema — Solana unstake amount bounds', () => {
    const context = {
        account: solAccount,
        symbol: solAccount.symbol,
        unstakableBalance: '3.42',
        decimals: 9,
    };

    beforeEach(() => {
        translate.mockClear();
    });

    it('suggests the whole smallest account when it cannot be split', async () => {
        await expect(validate('0.5', context)).rejects.toThrow(
            'earn.unstakeFormScreen.validation.invalidUnstakeAmountHigherOnly',
        );
        expect(translate).toHaveBeenCalledWith(
            'earn.unstakeFormScreen.validation.invalidUnstakeAmountHigherOnly',
            expect.objectContaining({ higher: '1.42 SOL', lower: undefined }),
        );
    });

    it('allows closing the 1.42 SOL account and splitting 1 SOL from the 2 SOL account', async () => {
        await expect(validate('2.42', context)).resolves.toMatchObject({ amount: '2.42' });
    });

    it('suggests both valid amounts around an invalid split', async () => {
        await expect(validate('2', context)).rejects.toThrow(
            'earn.unstakeFormScreen.validation.invalidUnstakeAmount',
        );
        expect(translate).toHaveBeenCalledWith(
            'earn.unstakeFormScreen.validation.invalidUnstakeAmount',
            expect.objectContaining({ higher: '2.42 SOL', lower: '1.42 SOL' }),
        );
    });
});

describe('unstakeFormValidationSchema — unstakable balance', () => {
    const context = {
        account: ethAccount,
        symbol: ethAccount.symbol,
        unstakableBalance: '2.05',
        decimals: 18,
    };

    it('allows the whole ETH balance including restaked rewards', async () => {
        await expect(validate('2.05', context)).resolves.toMatchObject({ amount: '2.05' });
    });

    it('rejects an amount above the unstakable balance', async () => {
        await expect(validate('2.06', context)).rejects.toThrow(
            'earn.unstakeFormScreen.validation.insufficientBalance',
        );
    });
});
