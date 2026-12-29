import { mockStakingState } from '@suite-common/earn-staking/mocks';
import { stakingAmountSchema } from '@suite-common/earn-staking-common';
import { mockStakingProductDescriptor } from '@suite-common/earn-staking-common/mocks';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { networkAmountToSmallestUnit } from '@suite-common/wallet-utils';
import { Form, useForm } from '@suite-native/forms';
import { getTranslation } from '@suite-native/intl';
import {
    renderHookWithStoreProvider,
    renderWithStoreProvider,
} from '@suite-native/test-utils-store';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { EarnWithdrawalFeesBanner } from './EarnWithdrawalFeesBanner';
import {
    type EarnFormContext,
    type EarnFormValues,
    earnFormValidationSchema,
} from '../../utils/earn/earnFormSchema';

const SOL_WITHDRAWAL_RESERVE = '0.02';

const sol = asNetworkSymbol('sol');
const { limits } = mockStakingProductDescriptor();
const descriptor = mockStakingProductDescriptor({
    networkSymbol: sol,
    limits: { ...limits, minWithdrawalAmount: stakingAmountSchema.parse('20000000') },
});

const translate = ((id: string) => id) as EarnFormContext['translate'];

const renderBanner = async ({
    balance,
    amount,
    isMaxSelected,
}: {
    balance: string;
    amount: string;
    isMaxSelected: boolean;
}) => {
    const account = mockWalletAccount({
        symbol: asNetworkSymbol('sol'),
        availableBalance: networkAmountToSmallestUnit(balance, asNetworkSymbol('sol')),
    });

    const { result } = await renderHookWithStoreProvider(() =>
        useForm<EarnFormValues>({
            validation: earnFormValidationSchema,
            mode: 'onTouched',
            context: { symbol: 'sol', availableBalance: balance, decimals: 9, translate },
            defaultValues: { amount, fiat: '' },
        }),
    );
    const form = result.current;

    return await renderWithStoreProvider(
        <EarnWithdrawalFeesBanner
            accountKey={account.key}
            symbol={asNetworkSymbol('sol')}
            isMaxSelected={isMaxSelected}
        />,
        {
            preloadedState: {
                earn: {
                    staking: mockStakingState({ platform: 'mobile', descriptors: [descriptor] }),
                },
                wallet: { accounts: [account] },
            },
            wrapper: ({ children }) => <Form form={form}>{children}</Form>,
        },
    );
};

describe('EarnWithdrawalFeesBanner', () => {
    it('renders nothing for a manually entered amount that leaves the withdrawal reserve intact', async () => {
        const { toJSON } = await renderBanner({ balance: '5', amount: '4', isMaxSelected: false });

        expect(toJSON()).toBeNull();
    });

    it('recommends the reserve for a manually entered amount that eats into it', async () => {
        const { getByText } = await renderBanner({
            balance: '5',
            amount: '4.99',
            isMaxSelected: false,
        });

        expect(
            getByText(
                getTranslation('earn.stakingFormScreen.withdrawalFeesRecommendation', {
                    amount: SOL_WITHDRAWAL_RESERVE,
                    displaySymbol: 'SOL',
                }),
            ),
        ).toBeTruthy();
    });

    it('confirms the kept reserve for the stake max amount, which leaves exactly the reserve', async () => {
        const { getByText } = await renderBanner({
            balance: '5',
            amount: '4.98',
            isMaxSelected: true,
        });

        expect(
            getByText(
                getTranslation('earn.stakingFormScreen.withdrawalFeesBanner', {
                    amount: SOL_WITHDRAWAL_RESERVE,
                    displaySymbol: 'SOL',
                }),
            ),
        ).toBeTruthy();
    });

    it('recommends the reserve when stake max can only leave the smaller fee buffer', async () => {
        // Below the minimum balance for staking the max amount reserves the 0.005 fee buffer only.
        const { getByText } = await renderBanner({
            balance: '1.01',
            amount: '1.005',
            isMaxSelected: true,
        });

        expect(
            getByText(
                getTranslation('earn.stakingFormScreen.withdrawalFeesRecommendation', {
                    amount: SOL_WITHDRAWAL_RESERVE,
                    displaySymbol: 'SOL',
                }),
            ),
        ).toBeTruthy();
    });
});
