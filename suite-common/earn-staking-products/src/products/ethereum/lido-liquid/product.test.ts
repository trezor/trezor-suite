import {
    STAKING_PRODUCT_ERROR_CODES,
    assertStakingPlan,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import {
    mockStakingAccount,
    mockStakingFeeInfo,
    mockStakingPosition,
    mockStakingRunOnDevice,
} from '@suite-common/earn-staking-common/mocks';
import type { TrezorBlockchainApi } from '@trezor/blockchain-core';
import type { TrezorConnectCoreMethods } from '@trezor/connect-common';
import { createMockDeps, mock, mockNotExpected } from '@trezor/dependency-injection';
import { LidoContractReads, getLidoDeployment } from '@trezor/network-ethereum-suite-common';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { ok } from '@trezor/type-utils';

import { type EthereumLidoLiquidProductDeps, createEthereumLidoLiquidProduct } from './product';

const networkSymbol = asNetworkSymbol('eth');
const deployment = getLidoDeployment(networkSymbol)!;
const account = mockStakingAccount();
const amount = stakingAmountSchema.parse('1000000000000000000');
const position = mockStakingPosition({
    details: { kind: 'liquid-token', contract: deployment.wstETH, balance: amount },
    operations: ['stake', 'unstake', 'withdraw'],
    balances: { ...mockStakingPosition().balances, withdrawable: amount },
});

const word = (value: bigint) => value.toString(16).padStart(64, '0');

const createProduct = (owner = account.descriptor) => {
    const ethereumSignTransaction = mock<TrezorConnectCoreMethods['ethereumSignTransaction']>(() =>
        Promise.resolve(ok({ v: '0x0', r: '0x1', s: '0x2', serializedTx: '0xsigned' })),
    );
    const deps = createMockDeps<EthereumLidoLiquidProductDeps>({
        fetch: null,
        fetchWithdrawalBalances: null,
        getTrezorConnect: () => ({ ethereumSignTransaction }),
        getTrezorBlockchain: () => ({
            estimateFee: mock<TrezorBlockchainApi['estimateFee']>(() =>
                Promise.resolve(
                    ok({
                        blockTime: 12,
                        minFee: 1,
                        maxFee: 100,
                        minPriorityFee: 1,
                        levels: [{ feePerUnit: '2100000000', feeLimit: '300000' }],
                    }),
                ),
            ),
            getAccountInfo: mock<TrezorBlockchainApi['getAccountInfo']>(() =>
                Promise.resolve(
                    ok({
                        descriptor: account.descriptor,
                        balance: account.balance,
                        availableBalance: account.availableBalance,
                        empty: false,
                        history: { total: 1, unconfirmed: 0 },
                        misc: { nonce: '7', confirmedNonce: '7' },
                    }),
                ),
            ),
            pushTransaction:
                mockNotExpected<TrezorBlockchainApi['pushTransaction']>('pushTransaction'),
            evmRpcCall: mock<TrezorBlockchainApi['evmRpcCall']>(({ data }) => {
                const status = LidoContractReads.getWithdrawalStatus.encode({ requestIds: [17n] });
                const claim = LidoContractReads.getClaimableEther.encode({
                    requestIds: [17n],
                    hints: [3n],
                });
                if (data === status) {
                    const result = [32n, 1n, 123n, 100n, BigInt(owner), 10n, 1n, 0n];

                    return Promise.resolve(ok({ data: `0x${result.map(word).join('')}` }));
                }

                if (data === claim) {
                    return Promise.resolve(ok({ data: `0x${[32n, 1n, 120n].map(word).join('')}` }));
                }

                throw new Error('Unexpected Lido contract read');
            }),
        }),
    });

    return {
        product: createEthereumLidoLiquidProduct({ networkSymbol, ...deps }),
        ethereumSignTransaction,
    };
};

it('skips approval only when the queue can spend the full wstETH amount', async () => {
    const { product } = createProduct();
    const plan = (allowance: string, wstETHAmounts = [amount.toString()]) =>
        product.planOperation({
            account,
            position,
            productInfo: null,
            operation: 'unstake',
            amount,
            options: { allowance, wstETHAmounts },
        });

    const approval = await plan('999999999999999999');
    assertStakingPlan(approval);
    expect(approval.steps.map(step => step.kind)).toEqual(['approve', 'unstake']);
    expect((await plan(amount)).steps.map(step => step.kind)).toEqual(['unstake']);
    await expect(plan(amount, ['1'])).rejects.toMatchObject({
        code: STAKING_PRODUCT_ERROR_CODES.unstakeSplitInvalid,
    });
});

it('limits withdrawals to the wstETH balance even when its value in ETH is higher', async () => {
    const { product } = createProduct();
    const tooMuch = position.balances.staked;
    await expect(
        product.planOperation({
            account,
            position,
            productInfo: null,
            operation: 'unstake',
            amount: tooMuch,
            options: { allowance: '0', wstETHAmounts: [tooMuch] },
        }),
    ).rejects.toMatchObject({ code: STAKING_PRODUCT_ERROR_CODES.unstakeAboveStaked });
});

const prepareClaim = async (owner?: string) => {
    const { product, ethereumSignTransaction } = createProduct(owner);
    const plan = await product.planOperation({
        account,
        position,
        productInfo: null,
        operation: 'withdraw',
        amount: null,
        options: { requestIds: ['17'], hints: ['3'], claimableAmount: '120' },
    });
    const params = { account, plan, step: plan.steps[0]!, transactions: [], productInfo: null };
    const composedStep = await product.composeStep({
        ...params,
        feeInfo: mockStakingFeeInfo(),
        customFee: null,
        stepOptions: {},
    });
    const sign = (unsignedTx = composedStep.unsignedTx) =>
        product.signStep({
            ...params,
            composedStep: { ...composedStep, unsignedTx },
            feeLevel: 'normal',
            reportDetails: () => {},
            getAccount: () => account,
            getTransactions: () => [],
            runOnDevice: mockStakingRunOnDevice(),
        });

    return { composedStep, sign, ethereumSignTransaction };
};

it('claims only the reviewed batch, with its checkpoint hints and no ETH sent', async () => {
    const { composedStep, sign, ethereumSignTransaction } = await prepareClaim();
    expect(composedStep.outputs).toEqual([{ address: deployment.withdrawalQueue, amount: '120' }]);
    const data = `0xe3afe0a3${[64n, 128n, 1n, 17n, 1n, 3n].map(word).join('')}`;
    expect(composedStep.unsignedTx).toMatchObject({
        to: deployment.withdrawalQueue,
        data,
        value: '0',
    });
    await expect(
        sign({ to: deployment.withdrawalQueue, data, value: '1', chainId: 1 }),
    ).rejects.toMatchObject({ code: STAKING_PRODUCT_ERROR_CODES.calldataMismatch });
    expect(ethereumSignTransaction).not.toHaveBeenCalled();
    await sign();
    expect(ethereumSignTransaction).toHaveBeenCalledTimes(1);
});

it('refuses to sign after a withdrawal NFT changes owner', async () => {
    const { sign, ethereumSignTransaction } = await prepareClaim(deployment.wstETH);
    await expect(sign()).rejects.toMatchObject({ isAccountStale: true });
    expect(ethereumSignTransaction).not.toHaveBeenCalled();
});
