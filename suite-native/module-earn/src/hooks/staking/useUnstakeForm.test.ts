import { mockStakingState } from '@suite-common/earn-staking/mocks';
import { stakingAmountSchema } from '@suite-common/earn-staking-common';
import {
    mockStakingPosition,
    mockStakingProductDescriptor,
} from '@suite-common/earn-staking-common/mocks';
import { messageSystemInitialState } from '@suite-common/message-system';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { act, renderHookWithStoreProvider } from '@suite-native/test-utils-store';
import { getEthereumStakingAddressByType } from '@trezor/network-ethereum-suite-common';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { StakeState } from '@trezor/network-solana/constants';
import { BigNumber } from '@trezor/utils';

import { useUnstakeForm } from './useUnstakeForm';
import { useComposeEarnFees } from '../earn/useComposeEarnFees';

jest.mock('../earn/useComposeEarnFees', () => ({ useComposeEarnFees: jest.fn(() => ({})) }));
// The ETH form also simulates the instant unstake amount, which needs no network here.
jest.mock('@suite-common/earn-staking', () => ({
    ...jest.requireActual('@suite-common/earn-staking'),
    useApproximateInstantUnstakeAmount: () => undefined,
}));

type ComposedFees = ReturnType<typeof useComposeEarnFees>;

const mockComposedFee = (feeInBaseUnits: string | null) =>
    jest.mocked(useComposeEarnFees).mockReturnValue({
        feeInBaseUnits,
        isFeeReady: feeInBaseUnits !== null,
    } as unknown as ComposedFees);

const solProduct = mockStakingProductDescriptor({
    networkSymbol: asNetworkSymbol('sol'),
    type: 'native',
    operations: ['stake', 'unstake', 'withdraw'],
    rewardsKind: 'expected',
});
const ethProduct = mockStakingProductDescriptor();
const selectedDevice = mockSuiteDevice();
const zero = stakingAmountSchema.parse('0');

const renderEthUnstake = (stakedWei: string) => {
    const account = mockWalletAccount({
        symbol: asNetworkSymbol('eth'),
        deviceState: selectedDevice.state?.staticSessionId,
    });
    const position = mockStakingPosition({
        productId: ethProduct.id,
        balances: {
            staked: stakingAmountSchema.parse(stakedWei),
            pending: zero,
            unstaking: zero,
            withdrawable: zero,
            rewards: zero,
        },
        unlocks: [],
        targets: [],
        operations: ['stake', 'unstake'],
    });

    return renderHookWithStoreProvider(() => useUnstakeForm(account.key), {
        preloadedState: {
            device: { devices: [selectedDevice], selectedDevice },
            messageSystem: messageSystemInitialState,
            earn: {
                staking: mockStakingState({
                    platform: 'mobile',
                    descriptors: [ethProduct],
                    positions: { [account.key]: [position] },
                }),
            },
            wallet: { accounts: [account] },
        },
    });
};

// The stake accounts feed the amount-bounds check of the form; their sum is the position.
const renderUnstake = (stakes: string[]) => {
    const account = mockWalletAccount(
        { symbol: asNetworkSymbol('sol'), deviceState: selectedDevice.state?.staticSessionId },
        {
            misc: {
                solStakingAccounts: stakes.map(stake => ({
                    status: StakeState.Active,
                    stake,
                    rentExemptReserve: '2282880',
                })),
            },
        },
    );
    const position = mockStakingPosition({
        productId: solProduct.id,
        balances: {
            staked: stakingAmountSchema.parse(BigNumber.sum(0, ...stakes).toFixed(0)),
            pending: zero,
            unstaking: zero,
            withdrawable: zero,
            rewards: zero,
        },
        unlocks: [],
        targets: [],
        operations: ['stake', 'unstake'],
    });

    return renderHookWithStoreProvider(() => useUnstakeForm(account.key), {
        preloadedState: {
            device: { devices: [selectedDevice], selectedDevice },
            messageSystem: messageSystemInitialState,
            earn: {
                staking: mockStakingState({
                    platform: 'mobile',
                    descriptors: [solProduct],
                    positions: { [account.key]: [position] },
                }),
            },
            wallet: { accounts: [account] },
        },
    });
};

describe('useUnstakeForm Solana amounts', () => {
    beforeEach(() => jest.clearAllMocks());

    it.each(['1', '1.1', '1.000000001', '3.5'])(
        'passes the exact valid amount %s SOL into staking composition',
        async amount => {
            const { result } = await renderUnstake(['3500000000']);
            await act(async () => {
                result.current?.form.setValue('amount', amount, { shouldValidate: true });
                await result.current?.form.trigger();
            });

            expect(result.current?.form.formState.isValid).toBe(true);
            expect(useComposeEarnFees).toHaveBeenLastCalledWith(
                expect.objectContaining({
                    formDraftPrefix: 'unstake',
                    formState: expect.objectContaining({
                        outputs: [expect.objectContaining({ amount })],
                    }),
                }),
            );
        },
    );

    it('explains the invalid split between 1 and 2 SOL accounts before estimating fees', async () => {
        const { result } = await renderUnstake(['1000000000', '2000000000']);
        await act(async () => {
            result.current?.form.setValue('amount', '1.1', { shouldValidate: true });
            await result.current?.form.trigger();
        });

        expect(result.current?.form.formState.isValid).toBe(false);
        expect(result.current?.form.formState.errors.amount?.type).toBe(
            'solana-unstake-amount-bounds',
        );
        expect(useComposeEarnFees).toHaveBeenLastCalledWith(
            expect.objectContaining({ formState: undefined }),
        );
    });
});

describe('useUnstakeForm network fee warning', () => {
    beforeEach(() => jest.clearAllMocks());

    const setAmount = async (
        result: { current: ReturnType<typeof useUnstakeForm> },
        amount: string,
    ) => {
        await act(async () => {
            result.current?.form.setValue('amount', amount, { shouldValidate: true });
            await result.current?.form.trigger();
        });
    };

    it('warns only once the composed fee is above the unstaked amount', async () => {
        mockComposedFee(null);
        const { result } = await renderUnstake(['3500000000']);
        await setAmount(result, '1');
        expect(result.current?.showNetworkFeeWarning).toBe(false);

        // 1.000000001 SOL fee against 1 SOL unstaked.
        mockComposedFee('1000000001');
        await setAmount(result, '1');
        expect(result.current?.showNetworkFeeWarning).toBe(true);
    });

    it('does not warn for a small ETH amount whose fee is still lower', async () => {
        // 0.0002 ETH fee against 0.01 ETH unstaked: the former fixed 0.02 ETH threshold warned here.
        mockComposedFee('200000000000000');
        const { result } = await renderEthUnstake('1000000000000000000');
        await setAmount(result, '0.01');

        expect(result.current?.form.formState.isValid).toBe(true);
        expect(useComposeEarnFees).toHaveBeenLastCalledWith(
            expect.objectContaining({
                formDraftPrefix: 'unstake',
                formState: expect.objectContaining({
                    outputs: [
                        expect.objectContaining({
                            address: getEthereumStakingAddressByType(
                                asNetworkSymbol('eth'),
                                'unstake',
                            ),
                        }),
                    ],
                }),
            }),
        );
        expect(result.current?.showNetworkFeeWarning).toBe(false);
    });
});
