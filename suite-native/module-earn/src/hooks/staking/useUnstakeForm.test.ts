import { type StakingDep } from '@suite-common/earn-staking';
import {
    mockStakingProductRepository,
    mockStakingServices,
    mockStakingState,
} from '@suite-common/earn-staking/mocks';
import {
    type StakingProductAdapter,
    type StakingProductDescriptor,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import {
    mockStakingPosition,
    mockStakingProductAdapter,
    mockStakingProductDescriptor,
} from '@suite-common/earn-staking-common/mocks';
import { messageSystemInitialState } from '@suite-common/message-system';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { type Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { getTranslation } from '@suite-native/intl';
import { act, renderHookWithStoreProvider } from '@suite-native/test-utils-store';
import { mock } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { StakeState } from '@trezor/network-solana/constants';
import { BigNumber } from '@trezor/utils';

import { useStakingFormOperation } from './useStakingFormOperation';
import { useUnstakeForm } from './useUnstakeForm';
import { SOLANA_UNSTAKE_AMOUNT_BOUNDS_ERROR } from '../../utils/staking/unstakeFormSchema';

jest.mock('./useStakingFormOperation');
// The ETH form also simulates the instant unstake amount, which needs no network here.
jest.mock('@suite-common/earn-staking', () => ({
    ...jest.requireActual('@suite-common/earn-staking'),
    useApproximateInstantUnstakeAmount: () => undefined,
}));

const mockOperationFee = (feeInBaseUnits: string | null) =>
    jest.mocked(useStakingFormOperation).mockReturnValue({
        fees: {} as ReturnType<typeof useStakingFormOperation>['fees'],
        isFeeReady: feeInBaseUnits !== null,
        feeInBaseUnits,
    });

const solProduct = mockStakingProductDescriptor({
    networkSymbol: asNetworkSymbol('sol'),
    type: 'native',
    operations: ['stake', 'unstake', 'withdraw'],
    rewardsKind: 'expected',
});
const ethProduct = mockStakingProductDescriptor();
const selectedDevice = mockSuiteDevice();
const zero = stakingAmountSchema.parse('0');

// As the products do: a position gives up to all it has staked.
const getAmountBounds = mock<StakingProductAdapter['getAmountBounds']>(({ position }) => ({
    min: stakingAmountSchema.parse('1'),
    max: position?.balances.staked ?? zero,
}));

type RenderUnstakeFormParams = {
    account: Account;
    descriptor: StakingProductDescriptor;
    staked: string;
    isSubmitted?: boolean;
};

const renderUnstakeForm = async ({
    account,
    descriptor,
    staked,
    isSubmitted = false,
}: RenderUnstakeFormParams) => {
    const position = mockStakingPosition({
        productId: descriptor.id,
        balances: {
            staked: stakingAmountSchema.parse(staked),
            pending: zero,
            unstaking: zero,
            withdrawable: zero,
            rewards: zero,
        },
        unlocks: [],
        targets: [],
        operations: ['stake', 'unstake'],
    });
    const adapter = mockStakingProductAdapter({ descriptor, getAmountBounds });
    const services: StakingDep = {
        staking: mockStakingServices({
            stakingProductRepository: mockStakingProductRepository({ get: mock(() => adapter) }),
        }),
    };

    return await renderHookWithStoreProvider(() => useUnstakeForm(account.key, isSubmitted), {
        services,
        preloadedState: {
            device: { devices: [selectedDevice], selectedDevice },
            messageSystem: messageSystemInitialState,
            earn: {
                staking: mockStakingState({
                    platform: 'mobile',
                    descriptors: [descriptor],
                    positions: { [account.key]: [position] },
                }),
            },
            wallet: { accounts: [account] },
        },
    });
};

const renderEthUnstake = (stakedWei: string, isSubmitted = false) =>
    renderUnstakeForm({
        account: mockWalletAccount({
            symbol: asNetworkSymbol('eth'),
            deviceState: selectedDevice.state?.staticSessionId,
        }),
        descriptor: ethProduct,
        staked: stakedWei,
        isSubmitted,
    });

// The stake accounts feed the split rule of the form; their sum is the position.
const renderSolUnstake = (stakes: string[]) =>
    renderUnstakeForm({
        account: mockWalletAccount(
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
        ),
        descriptor: solProduct,
        staked: BigNumber.sum(0, ...stakes).toFixed(0),
    });

type Rendered = Awaited<ReturnType<typeof renderUnstakeForm>>;

const typeAmount = ({ result }: Rendered, amount: string) =>
    act(async () => {
        result.current?.form.setValue('amount', amount, { shouldValidate: true });
        await result.current?.form.trigger();
    });

// The hook does not subscribe to the form's errors, so they are read from the field itself.
const getAmountError = ({ result }: Rendered) => result.current?.form.getFieldState('amount').error;

beforeEach(() => {
    jest.clearAllMocks();
    mockOperationFee(null);
});

describe('useUnstakeForm', () => {
    it('prepares nothing before an amount is entered', async () => {
        const { result } = await renderEthUnstake('2050000000000000000');

        expect(useStakingFormOperation).toHaveBeenLastCalledWith({
            accountKey: result.current?.account.key,
            stakeType: 'unstake',
            amount: null,
            isEnabled: false,
        });
    });

    it('hands an amount the position has staked to the engine in base units', async () => {
        const rendered = await renderEthUnstake('2050000000000000000');

        await typeAmount(rendered, '0.01');

        expect(useStakingFormOperation).toHaveBeenLastCalledWith({
            accountKey: rendered.result.current?.account.key,
            stakeType: 'unstake',
            amount: '10000000000000000',
            isEnabled: true,
        });
        expect(getAmountError(rendered)).toBeUndefined();
    });

    it('shows what is staked and offers the most the product gives up as the maximum', async () => {
        const { result } = await renderEthUnstake('2050000000000000000');

        expect(result.current?.stakedBalance).toBe('2.05');
        expect(result.current?.maxAmount).toBe('2.05');
    });

    it('prepares nothing for more than is staked, and says why', async () => {
        const rendered = await renderEthUnstake('2050000000000000000');

        await typeAmount(rendered, '2.06');

        expect(useStakingFormOperation).toHaveBeenLastCalledWith(
            expect.objectContaining({ amount: null, isEnabled: false }),
        );
        expect(getAmountError(rendered)?.message).toBe(
            getTranslation('earn.unstakeFormScreen.validation.insufficientBalance'),
        );
    });

    it('holds its operation once the unstake is submitted', async () => {
        const rendered = await renderEthUnstake('2050000000000000000', true);

        await typeAmount(rendered, '1');

        expect(useStakingFormOperation).toHaveBeenLastCalledWith(
            expect.objectContaining({ amount: '1000000000000000000', isEnabled: false }),
        );
    });
});

describe('useUnstakeForm Solana amounts', () => {
    it.each([
        ['1', '1000000000'],
        ['1.1', '1100000000'],
        ['1.000000001', '1000000001'],
        ['3.5', '3500000000'],
    ])('hands the exact amount of %s SOL to the engine', async (amount, lamports) => {
        const rendered = await renderSolUnstake(['3500000000']);

        await typeAmount(rendered, amount);

        expect(useStakingFormOperation).toHaveBeenLastCalledWith(
            expect.objectContaining({ amount: lamports, isEnabled: true }),
        );
        expect(getAmountError(rendered)).toBeUndefined();
    });

    it('prepares nothing for an amount that splits neither the 1 nor the 2 SOL account', async () => {
        const rendered = await renderSolUnstake(['1000000000', '2000000000']);

        await typeAmount(rendered, '1.1');

        expect(useStakingFormOperation).toHaveBeenLastCalledWith(
            expect.objectContaining({ amount: null, isEnabled: false }),
        );
        expect(getAmountError(rendered)?.type).toBe(SOLANA_UNSTAKE_AMOUNT_BOUNDS_ERROR);
    });
});

describe('useUnstakeForm network fee warning', () => {
    // 1.000000001 SOL fee against 1 SOL unstaked.
    it.each([
        [null, false],
        ['1000000001', true],
    ])('with a fee of %s against 1 SOL unstaked, warns: %s', async (feeInBaseUnits, isWarned) => {
        mockOperationFee(feeInBaseUnits);
        const rendered = await renderSolUnstake(['3500000000']);

        await typeAmount(rendered, '1');

        expect(rendered.result.current?.showNetworkFeeWarning).toBe(isWarned);
    });

    it('does not warn for a small ETH amount whose fee is still lower', async () => {
        // 0.0002 ETH fee against 0.01 ETH unstaked.
        mockOperationFee('200000000000000');
        const rendered = await renderEthUnstake('1000000000000000000');

        await typeAmount(rendered, '0.01');

        expect(rendered.result.current?.showNetworkFeeWarning).toBe(false);
    });
});
