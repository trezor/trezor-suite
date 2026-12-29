import { createSolanaRpcFromTransport, getAddressDecoder, isJsonRpcPayload } from '@solana/kit';
import type { RpcTransport } from '@solana/kit';

import { MAX_CLAIM_ACCOUNTS } from '../constants';
import type { PrepareStakeSolTxResponse } from '../types';
import {
    getSolanaValidatorFixtures,
    mockNow,
    mockSender,
    mockStakeAccount,
    stakeTransactionFixtures,
} from './__fixtures__/staking.fixture';
import {
    getSolanaStakingData,
    prepareClaimSolTx,
    prepareStakeSolTx,
    prepareUnstakeSolTx,
    selectSolanaValidator,
    unstake,
} from './staking';

const mockConnection = (rpcResults: Record<string, unknown>) => {
    const transport: RpcTransport = <TResponse>({ payload }: Parameters<RpcTransport>[0]) => {
        if (!isJsonRpcPayload(payload) || !(payload.method in rpcResults)) {
            return Promise.reject(new Error('Unexpected RPC request'));
        }

        return Promise.resolve({
            jsonrpc: '2.0',
            result: rpcResults[payload.method],
        } as TResponse);
    };

    return createSolanaRpcFromTransport(transport);
};

const OTHER_VOTE_ACCOUNT = 'Vote111111111111111111111111111111111111111';

const getSerializedMessage = (response: PrepareStakeSolTxResponse) =>
    response.success ? response.txShim.serializeMessage() : response.errorMessage;

describe('selectSolanaValidator', () => {
    getSolanaValidatorFixtures.forEach(fixture => {
        it(fixture.description, () => {
            const result = selectSolanaValidator(fixture.symbol);
            expect(result).toBe(fixture.result);
        });
    });
});

describe('stake account layout', () => {
    const validator = selectSolanaValidator('dsol');

    beforeEach(() => {
        jest.useFakeTimers({ now: mockNow });
    });

    afterEach(() => {
        jest.useRealTimers();
        jest.restoreAllMocks();
    });

    it.each([1, 15, 16, 17])('rejects an invalid split across %s active accounts', async count => {
        const getProgramAccounts = Array.from({ length: count }, (_, index) =>
            mockStakeAccount({
                pubkey: getAddressDecoder().decode(new Uint8Array(32).fill(index + 3)),
                stake: 2_000_000_000,
                deactivationEpoch: 18_446_744_073_709_551_615n,
            }),
        );
        const connection = mockConnection({
            ...stakeTransactionFixtures.unstakeWithSplit.rpcResults,
            getProgramAccounts,
        });

        for (const lamports of [500_000_000n, 1_500_000_000n]) {
            await expect(
                unstake({ connection, sender: mockSender, lamports, source: '1' }),
            ).rejects.toThrow('Unstake amount cannot be split');
        }

        const split = await unstake({
            connection,
            sender: mockSender,
            lamports: 1_000_000_000n,
            source: '1',
        });
        expect(split.unstakeAmount).toBe(1_000_000_000n);
        const full = await unstake({
            connection,
            sender: mockSender,
            lamports: BigInt(count) * 2_000_000_000n,
            source: '1',
        });
        expect(full.unstakeAmount).toBe(BigInt(Math.min(count, 16)) * 2_000_000_000n);
    });

    it('builds stake transaction with sysvar and config accounts', async () => {
        const { rpcResults, message } = stakeTransactionFixtures.stake;

        const response = await prepareStakeSolTx({
            from: mockSender,
            amount: '1',
            connection: mockConnection(rpcResults),
            validator,
        });

        expect(getSerializedMessage(response)).toBe(message);
    });

    it('builds unstake transaction with clock sysvar account', async () => {
        const { rpcResults, message } = stakeTransactionFixtures.unstake;

        const response = await prepareUnstakeSolTx({
            from: mockSender,
            amount: '7',
            connection: mockConnection(rpcResults),
            validator,
        });

        expect(getSerializedMessage(response)).toBe(message);
    });

    it('unstakes only from Everstake stake accounts', async () => {
        const { rpcResults } = stakeTransactionFixtures.unstakeIgnoringOtherValidators;

        const response = await prepareUnstakeSolTx({
            from: mockSender,
            amount: '7',
            connection: mockConnection(rpcResults),
            validator,
        });

        expect(getSerializedMessage(response)).toBe(stakeTransactionFixtures.unstake.message);
    });

    it('unstakes from the vote accounts it is given instead of the Everstake ones', async () => {
        jest.spyOn(console, 'warn').mockImplementation(() => {});
        const { rpcResults } = stakeTransactionFixtures.unstakeIgnoringOtherValidators;
        const unstakeFromOtherValidator = (amount: string) =>
            prepareUnstakeSolTx({
                from: mockSender,
                amount,
                connection: mockConnection(rpcResults),
                validator,
                voteAccounts: [OTHER_VOTE_ACCOUNT],
            });

        await expect(unstakeFromOtherValidator('1')).resolves.toMatchObject({
            success: true,
            solanaTxMeta: { deviceAmountLamports: '1000000000' },
        });
        await expect(unstakeFromOtherValidator('7')).resolves.toMatchObject({
            success: false,
            errorCode: 'INSUFFICIENT_ACTIVE_STAKE',
        });
    });

    it('selects the same of two equal stakes whatever order the RPC lists them in', async () => {
        const mockEqualStakeAccount = (fill: number) =>
            mockStakeAccount({
                pubkey: getAddressDecoder().decode(new Uint8Array(32).fill(fill)),
                stake: 5_000_000_000,
                deactivationEpoch: 18_446_744_073_709_551_615n,
            });
        const first = mockEqualStakeAccount(3);
        const second = mockEqualStakeAccount(4);
        const unstakeListed = (getProgramAccounts: ReturnType<typeof mockStakeAccount>[]) =>
            prepareUnstakeSolTx({
                from: mockSender,
                amount: '5',
                connection: mockConnection({
                    ...stakeTransactionFixtures.unstake.rpcResults,
                    getProgramAccounts,
                }),
                validator,
            });

        const listed = await unstakeListed([first, second]);
        const reversed = await unstakeListed([second, first]);

        expect(listed.success).toBe(true);
        expect(getSerializedMessage(reversed)).toBe(getSerializedMessage(listed));
    });

    it('reports an unstake above the active stake as insufficient active stake', async () => {
        const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
        jest.spyOn(console, 'warn').mockImplementation(() => {});
        const { rpcResults } = stakeTransactionFixtures.unstake;

        const response = await prepareUnstakeSolTx({
            from: mockSender,
            amount: '1000',
            connection: mockConnection(rpcResults),
            validator,
        });

        expect(response).toEqual({
            success: false,
            errorCode: 'INSUFFICIENT_ACTIVE_STAKE',
            errorMessage: expect.stringContaining('Active stake less than requested'),
        });
        expect(consoleErrorSpy).not.toHaveBeenCalled();
    });

    it('reports a split the stake accounts do not admit as an invalid split', async () => {
        const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
        jest.spyOn(console, 'warn').mockImplementation(() => {});
        const { rpcResults } = stakeTransactionFixtures.unstakeWithSplit;

        // The 5 SOL account cannot leave a valid remainder for a 4.5 SOL unstake.
        const response = await prepareUnstakeSolTx({
            from: mockSender,
            amount: '4.5',
            connection: mockConnection(rpcResults),
            validator,
        });

        expect(response).toEqual({
            success: false,
            errorCode: 'INVALID_SPLIT',
            errorMessage: expect.stringContaining('Unstake amount cannot be split'),
        });
        expect(consoleErrorSpy).not.toHaveBeenCalled();
    });

    it.each([
        {
            operation: 'a stake, which creates its own account',
            prepare: () =>
                prepareStakeSolTx({
                    from: mockSender,
                    amount: '1',
                    connection: mockConnection(stakeTransactionFixtures.stake.rpcResults),
                    validator,
                    source: '1',
                }),
            sourceStakeAccounts: [],
        },
        {
            operation: 'an unstake of whole accounts, the smaller first',
            prepare: () =>
                prepareUnstakeSolTx({
                    from: mockSender,
                    amount: '7',
                    connection: mockConnection(stakeTransactionFixtures.unstake.rpcResults),
                    validator,
                }),
            sourceStakeAccounts: [
                { address: 'CktRuQ2mttgRGkXJtyksdKHjUdc2C4TgDzyB98oEzy8', lamports: '2000000000' },
                { address: 'GgBaCs3NCBuZN12kCJgAW63ydqohFkHEdfdEXBPzLHq', lamports: '5000000000' },
            ],
        },
        {
            operation: 'an unstake that splits an account, with the part it takes',
            prepare: () =>
                prepareUnstakeSolTx({
                    from: mockSender,
                    amount: '2',
                    connection: mockConnection(
                        stakeTransactionFixtures.unstakeWithSplit.rpcResults,
                    ),
                    validator,
                }),
            sourceStakeAccounts: [
                { address: 'GgBaCs3NCBuZN12kCJgAW63ydqohFkHEdfdEXBPzLHq', lamports: '2000000000' },
            ],
        },
        {
            operation: 'a claim, with the withdrawn balance of each account',
            prepare: () =>
                prepareClaimSolTx({
                    from: mockSender,
                    connection: mockConnection(stakeTransactionFixtures.claim.rpcResults),
                }),
            sourceStakeAccounts: [
                { address: 'LbUiWL3xVV8hTFYBVdbTNrpDo41NKS6o3LHHuDzjfcY', lamports: '3002282880' },
            ],
        },
    ])('names the stake accounts $operation draws on', async ({ prepare, sourceStakeAccounts }) => {
        await expect(prepare()).resolves.toMatchObject({
            success: true,
            solanaTxMeta: { sourceStakeAccounts },
        });
    });

    it('reports any other unstake failure as unknown', async () => {
        const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

        const response = await prepareUnstakeSolTx({
            from: mockSender,
            amount: '7',
            connection: mockConnection({}),
            validator,
        });

        expect(response).toEqual({
            success: false,
            errorCode: 'UNKNOWN',
            errorMessage: expect.stringContaining('Failed to fetch delegations'),
        });
        expect(consoleErrorSpy).toHaveBeenCalledWith(
            new Error('Preparing a Solana unstake failed: Error'),
        );
    });

    it('builds split unstake transaction with clock sysvar account', async () => {
        const { rpcResults, message } = stakeTransactionFixtures.unstakeWithSplit;

        const response = await prepareUnstakeSolTx({
            from: mockSender,
            amount: '2',
            connection: mockConnection(rpcResults),
            validator,
        });

        expect(getSerializedMessage(response)).toBe(message);
    });

    describe('Everstake claim selection', () => {
        const { rpcResults, message } = stakeTransactionFixtures.claim;
        const externalStakeAccounts = Array.from({ length: MAX_CLAIM_ACCOUNTS }, (_, index) =>
            mockStakeAccount({
                pubkey: getAddressDecoder().decode(new Uint8Array(32).fill(index + 10)),
                stake: 7_000_000_000,
                deactivationEpoch: 850,
                voterPubkey: OTHER_VOTE_ACCOUNT,
            }),
        );

        it('claims the full Everstake balance including rent after skipping external accounts', async () => {
            const connection = mockConnection({
                ...rpcResults,
                getProgramAccounts: [...externalStakeAccounts, ...rpcResults.getProgramAccounts],
            });

            const response = await prepareClaimSolTx({ from: mockSender, connection });

            expect(getSerializedMessage(response)).toBe(message);
            expect(response).toMatchObject({
                success: true,
                solanaTxMeta: { deviceAmountLamports: '3002282880' },
            });
        });

        it('claims from the vote accounts it is given instead of the Everstake ones', async () => {
            const connection = mockConnection({
                ...rpcResults,
                getProgramAccounts: [...rpcResults.getProgramAccounts, externalStakeAccounts[0]],
            });

            const response = await prepareClaimSolTx({
                from: mockSender,
                connection,
                voteAccounts: [OTHER_VOTE_ACCOUNT],
            });

            expect(response).toMatchObject({
                success: true,
                solanaTxMeta: { deviceAmountLamports: '7002282880' },
            });
        });

        it('has nothing to claim when only external stake accounts are claimable', async () => {
            const connection = mockConnection({
                ...rpcResults,
                getProgramAccounts: [externalStakeAccounts[0]],
            });

            await expect(
                prepareClaimSolTx({ from: mockSender, connection }),
            ).resolves.toMatchObject({ success: false, errorCode: 'NO_CLAIMABLE_STAKE' });
        });
    });

    it('builds claim transaction with sysvar accounts', async () => {
        const { rpcResults, message } = stakeTransactionFixtures.claim;

        const response = await prepareClaimSolTx({
            from: mockSender,
            connection: mockConnection(rpcResults),
        });

        expect(getSerializedMessage(response)).toBe(message);
    });

    it('prepares a claim with fee rate 1e5 as the same transaction as the integer estimate', async () => {
        const feePerUnit = '1e5';
        const { rpcResults, message } = stakeTransactionFixtures.claim;

        const response = await prepareClaimSolTx({
            from: mockSender,
            connection: mockConnection(rpcResults),
            estimatedFee: { feePerUnit, feeLimit: '200000' },
        });

        expect(getSerializedMessage(response)).toBe(message);
    });

    it('marks a deactivated stake as claimable only after its lockup expires', async () => {
        const { rpcResults } = stakeTransactionFixtures.claim;
        const lockedStake = mockStakeAccount({
            pubkey: getAddressDecoder().decode(new Uint8Array(32).fill(5)),
            stake: 3_000_000_000,
            deactivationEpoch: 850,
            lockupEpoch: 901,
        });
        const connection = mockConnection({ ...rpcResults, getProgramAccounts: [lockedStake] });

        await expect(getSolanaStakingData(connection, mockSender, 900)).resolves.toMatchObject([
            { status: 'deactivated', isClaimable: false },
        ]);
        await expect(prepareClaimSolTx({ from: mockSender, connection })).resolves.toMatchObject({
            success: false,
            errorCode: 'NO_CLAIMABLE_STAKE',
        });
        await expect(getSolanaStakingData(connection, mockSender, 901)).resolves.toMatchObject([
            { status: 'deactivated', isClaimable: true },
        ]);
    });

    it.each([
        ['withdrawn accounts', []],
        ['active accounts', stakeTransactionFixtures.unstake.rpcResults.getProgramAccounts],
    ])('returns a recoverable result when fresh RPC data contains only %s', async (_, accounts) => {
        const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

        try {
            const response = await prepareClaimSolTx({
                from: mockSender,
                connection: mockConnection({
                    getProgramAccounts: accounts,
                    getEpochInfo: { epoch: 900 },
                }),
            });

            expect(response).toEqual({
                success: false,
                errorCode: 'NO_CLAIMABLE_STAKE',
                errorMessage: 'No stake is currently available to claim.',
            });
            expect(consoleErrorSpy).not.toHaveBeenCalled();
        } finally {
            consoleErrorSpy.mockRestore();
        }
    });

    it('returns a recoverable invalid-fee result for every staking operation', async () => {
        const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
        const estimatedFee = { feePerUnit: 'NaN', feeLimit: '200000' };
        const params = { from: mockSender, connection: mockConnection({}), estimatedFee };

        try {
            const responses = await Promise.all([
                prepareStakeSolTx({ ...params, amount: '1', validator }),
                prepareUnstakeSolTx({ ...params, amount: '1', validator }),
                prepareClaimSolTx(params),
            ]);

            for (const response of responses) {
                expect(response).toEqual({
                    success: false,
                    errorCode: 'INVALID_FEE',
                    errorMessage: 'Invalid Solana staking fee estimate.',
                });
            }
            expect(consoleErrorSpy).not.toHaveBeenCalled();
        } finally {
            consoleErrorSpy.mockRestore();
        }
    });
});
