import { type StakingDep } from '@suite-common/earn-staking';
import {
    mockStakingProductRepository,
    mockStakingServices,
    mockStakingState,
} from '@suite-common/earn-staking/mocks';
import { stakingAmountSchema } from '@suite-common/earn-staking-common';
import {
    mockStakingProductAdapter,
    mockStakingProductDescriptor,
} from '@suite-common/earn-staking-common/mocks';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { getTranslation } from '@suite-native/intl';
import { act, renderHookWithStoreProvider } from '@suite-native/test-utils-store';
import { mock } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { useStakingForm } from './useStakingForm';
import { useStakingFormOperation } from './useStakingFormOperation';

jest.mock('./useStakingFormOperation');

const account = mockWalletAccount({
    symbol: asNetworkSymbol('eth'),
    availableBalance: '3000000000000000000',
});
const descriptor = mockStakingProductDescriptor();
// The product stakes from 0.1 ETH and keeps 0.01 ETH of the 3 ETH back for later fees.
const bounds = {
    min: stakingAmountSchema.parse('100000000000000000'),
    max: stakingAmountSchema.parse('2990000000000000000'),
};

const renderStakingForm = async (isSubmitted = false) => {
    const adapter = mockStakingProductAdapter({ descriptor, getAmountBounds: mock(() => bounds) });
    const services: StakingDep = {
        staking: mockStakingServices({
            stakingProductRepository: mockStakingProductRepository({ get: mock(() => adapter) }),
        }),
    };

    return await renderHookWithStoreProvider(() => useStakingForm(account.key, isSubmitted), {
        services,
        preloadedState: {
            earn: { staking: mockStakingState({ platform: 'mobile', descriptors: [descriptor] }) },
            wallet: {
                accounts: [account],
                settings: { localCurrency: 'usd', bitcoinAmountUnit: 0 },
            },
        },
    });
};

type Rendered = Awaited<ReturnType<typeof renderStakingForm>>;

const typeAmount = ({ result }: Rendered, amount: string) =>
    act(async () => {
        result.current?.form.setValue('amount', amount, { shouldValidate: true });
        await result.current?.form.trigger();
    });

// The hook does not subscribe to the form's errors, so they are read from the field itself.
const getAmountError = ({ result }: Rendered) =>
    result.current?.form.getFieldState('amount').error?.message;

describe('useStakingForm', () => {
    beforeEach(() => {
        jest.mocked(useStakingFormOperation).mockReturnValue({
            fees: {} as ReturnType<typeof useStakingFormOperation>['fees'],
            isFeeReady: false,
            feeInBaseUnits: null,
        });
    });

    it('prepares nothing before an amount is entered', async () => {
        await renderStakingForm();

        expect(useStakingFormOperation).toHaveBeenLastCalledWith({
            accountKey: account.key,
            stakeType: 'stake',
            amount: null,
            isEnabled: false,
        });
    });

    it('hands an amount within the bounds of the product to the engine in base units', async () => {
        const rendered = await renderStakingForm();

        await typeAmount(rendered, '1');

        expect(useStakingFormOperation).toHaveBeenLastCalledWith({
            accountKey: account.key,
            stakeType: 'stake',
            amount: '1000000000000000000',
            isEnabled: true,
        });
        expect(getAmountError(rendered)).toBeUndefined();
    });

    it.each([
        ['0.05', 'earn.stakingFormScreen.validation.amountBelowMinimum'],
        ['2.995', 'earn.stakingFormScreen.validation.feeBufferReserve'],
        ['3.5', 'earn.stakingFormScreen.validation.insufficientBalance'],
    ] as const)(
        'prepares nothing for %s, which the bounds refuse, and says why',
        async (amount, messageId) => {
            const rendered = await renderStakingForm();

            await typeAmount(rendered, amount);

            expect(useStakingFormOperation).toHaveBeenLastCalledWith(
                expect.objectContaining({ amount: null, isEnabled: false }),
            );
            expect(getAmountError(rendered)).toBe(
                getTranslation(messageId, { amount: '0.1', symbol: 'ETH' }),
            );
        },
    );

    it('offers the most the product takes as the maximum', async () => {
        const { result } = await renderStakingForm();

        expect(result.current?.maxAmount).toBe('2.99');
    });

    it('holds its operation once the stake is submitted', async () => {
        const rendered = await renderStakingForm(true);

        await typeAmount(rendered, '1');

        expect(useStakingFormOperation).toHaveBeenLastCalledWith(
            expect.objectContaining({ amount: '1000000000000000000', isEnabled: false }),
        );
    });
});
