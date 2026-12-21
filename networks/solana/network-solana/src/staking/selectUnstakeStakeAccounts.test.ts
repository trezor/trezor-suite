import { MAX_DEACTIVATE_ACCOUNTS_WITH_SPLIT, MIN_STAKE_DELEGATION } from '../constants';
import { selectSolanaUnstakeStakeAccounts } from './selectUnstakeStakeAccounts';

const SOL = 1_000_000_000n;

const account = (name: string, stake: bigint) => ({ address: name, stake });

describe('selectSolanaUnstakeStakeAccounts', () => {
    it('deactivates the smallest accounts first below the per-transaction cap', () => {
        const accounts = [account('large', 5n * SOL), account('small', 2n * SOL)];

        expect(selectSolanaUnstakeStakeAccounts(accounts, 7n * SOL)).toEqual({
            status: 'selected',
            deactivate: [accounts[1], accounts[0]],
            split: null,
        });
    });

    it('splits the remainder off the next account', () => {
        const accounts = [account('large', 5n * SOL), account('small', 2n * SOL)];

        expect(selectSolanaUnstakeStakeAccounts(accounts, 3n * SOL)).toEqual({
            status: 'selected',
            deactivate: [accounts[1]],
            split: { account: accounts[0], lamports: 1n * SOL },
        });
    });

    it('orders equal stakes by address, whatever order they are listed in', () => {
        const first = account('A', 5n * SOL);
        const second = account('B', 5n * SOL);

        expect(selectSolanaUnstakeStakeAccounts([second, first], 5n * SOL)).toEqual(
            selectSolanaUnstakeStakeAccounts([first, second], 5n * SOL),
        );
        expect(selectSolanaUnstakeStakeAccounts([second, first], 5n * SOL)).toMatchObject({
            deactivate: [first],
        });
    });

    it('keeps the listed order of equal stakes without addresses', () => {
        const accounts = [{ stake: 5n * SOL }, { stake: 5n * SOL }];

        expect(selectSolanaUnstakeStakeAccounts(accounts, 5n * SOL)).toMatchObject({
            deactivate: [accounts[0]],
        });
    });

    it.each([
        { name: 'takes less than the minimum delegation', lamports: MIN_STAKE_DELEGATION - 1n },
        {
            name: 'leaves less than the minimum delegation',
            lamports: 10n * SOL - MIN_STAKE_DELEGATION + 1n,
        },
    ])('refuses a split that $name', ({ lamports }) => {
        expect(selectSolanaUnstakeStakeAccounts([account('only', 10n * SOL)], lamports)).toEqual({
            status: 'invalid-split',
        });
    });

    it('allows a split that leaves exactly the minimum on both sides', () => {
        const only = account('only', 2n * MIN_STAKE_DELEGATION);

        expect(selectSolanaUnstakeStakeAccounts([only], MIN_STAKE_DELEGATION)).toEqual({
            status: 'selected',
            deactivate: [],
            split: { account: only, lamports: MIN_STAKE_DELEGATION },
        });
    });

    it('takes the largest accounts first at the cap and stops there', () => {
        const accounts = Array.from(
            { length: MAX_DEACTIVATE_ACCOUNTS_WITH_SPLIT + 1 },
            (_, index) =>
                account(`account-${String(index).padStart(2, '0')}`, BigInt(index + 1) * SOL),
        );
        const total = accounts.reduce((sum, { stake }) => sum + stake, 0n);

        const selection = selectSolanaUnstakeStakeAccounts(accounts, total);

        expect(selection).toMatchObject({ status: 'selected', split: null });
        if (selection.status !== 'selected') throw new Error('unreachable');
        expect(selection.deactivate).toHaveLength(MAX_DEACTIVATE_ACCOUNTS_WITH_SPLIT);
        expect(selection.deactivate[0]).toBe(accounts[MAX_DEACTIVATE_ACCOUNTS_WITH_SPLIT]);
    });

    it('selects nothing for nothing', () => {
        expect(selectSolanaUnstakeStakeAccounts([account('only', SOL)], 0n)).toEqual({
            status: 'selected',
            deactivate: [],
            split: null,
        });
    });
});
