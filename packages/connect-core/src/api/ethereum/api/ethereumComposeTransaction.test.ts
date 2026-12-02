import type {
    EthereumComposeOutput,
    EthereumComposeTransaction as EthereumComposeTransactionParams,
    FeeLevel,
    TokenInfo,
} from '@trezor/connect-common';
import { BigNumber } from '@trezor/utils';

import EthereumComposeTransaction from './ethereumComposeTransaction';
import * as fixtures from '../__fixtures__/ethereumComposeTransaction';

const compose = (params: EthereumComposeTransactionParams) =>
    new EthereumComposeTransaction({
        payload: { method: 'ethereumComposeTransaction', ...params },
    }).run();

type ComposeOutputParams = {
    availableBalance: string;
    output: EthereumComposeOutput;
    feeLevel: FeeLevel;
    token?: TokenInfo;
};

const composeOutput = ({ availableBalance, output, feeLevel, token }: ComposeOutputParams) =>
    compose({
        output,
        feeLevels: [feeLevel],
        token,
        account: {
            availableBalance,
            // As Suite gives the balance of the token, in its smallest units.
            tokenBalance:
                token && new BigNumber(token.balance!).shiftedBy(token.decimals).toString(10),
        },
    });

describe('EthereumComposeTransaction', () => {
    fixtures.composeOutput.forEach(f => {
        it(f.description, async () => {
            await expect(composeOutput(f.input)).resolves.toEqual([f.result]);
        });
    });

    it.each([
        {
            description: 'amount fits but fee does not',
            balance: '1000100000000000000',
            error: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE',
        },
        {
            description: 'amount uses the exact balance',
            balance: '1000000000000000000',
            error: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE',
        },
        {
            description: 'one wei below amount plus fee',
            balance: '1000209999999999999',
            error: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE',
        },
        {
            description: 'amount itself exceeds the balance',
            balance: '999999999999999999',
            error: 'AMOUNT_IS_NOT_ENOUGH',
        },
        {
            description: 'exact coverage of amount plus fee',
            balance: '1000210000000000000',
            error: undefined,
        },
    ])('classifies a balance shortfall when $description', async ({ balance, error }) => {
        const [result] = await composeOutput({
            availableBalance: balance,
            output: { type: 'payment', address: 'A', amount: '1000000000000000000' },
            feeLevel: { label: 'normal', feePerUnit: '10', feeLimit: '21000', blocks: 1 },
        });

        if (error) {
            expect(result).toEqual({ type: 'error', error });
        } else {
            expect(result).toMatchObject({
                type: 'final',
                fee: '210000000000000',
                totalSpent: balance,
            });
        }
    });

    describe('a token approval', () => {
        const CONTRACT = '0x1234567890abcdef1234567890abcdef12345678';
        const token: TokenInfo = { standard: 'ERC20', contract: CONTRACT, decimals: 6 };
        const approve = (availableBalance: string) =>
            compose({
                output: { type: 'payment', address: CONTRACT, amount: '0' },
                feeLevels: [{ label: 'normal', feePerUnit: '10', feeLimit: '50000', blocks: -1 }],
                token,
                account: { availableBalance },
            });

        it('spends nothing but the fee', async () => {
            await expect(approve('1000000000000000000')).resolves.toMatchObject([
                {
                    type: 'final',
                    totalSpent: '0',
                    fee: '500000000000000',
                    outputs: [{ address: CONTRACT, amount: '0' }],
                    token,
                },
            ]);
        });

        it('fails when the balance does not cover the fee', async () => {
            await expect(approve('100000000000000')).resolves.toEqual([
                { type: 'error', error: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE_WITH_ETH_AMOUNT' },
            ]);
        });
    });
});
