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
    const context = { account: solAccount, maxAmount: '3.42', decimals: 9 };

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

describe('unstakeFormValidationSchema — the most the position gives up', () => {
    const context = { account: ethAccount, maxAmount: '2.05', decimals: 18 };

    it('allows the whole ETH balance including restaked rewards', async () => {
        await expect(validate('2.05', context)).resolves.toMatchObject({ amount: '2.05' });
    });

    it('rejects an amount above it', async () => {
        await expect(validate('2.06', context)).rejects.toThrow(
            'earn.unstakeFormScreen.validation.insufficientBalance',
        );
    });

    it('holds an unstake to what is staked alone, not to the most a stake may be', async () => {
        const largePosition = { ...context, maxAmount: '2000000' };

        await expect(validate('1500000', largePosition)).resolves.toMatchObject({
            amount: '1500000',
        });
    });

    it('rejects zero and an amount finer than the network counts', async () => {
        await expect(validate('0', context)).rejects.toThrow(
            'earn.earnAmountValidation.amountIsZero',
        );
        await expect(validate('1.0000000000000000001', context)).rejects.toThrow(
            'earn.earnAmountValidation.tooManyDecimals',
        );
    });
});
