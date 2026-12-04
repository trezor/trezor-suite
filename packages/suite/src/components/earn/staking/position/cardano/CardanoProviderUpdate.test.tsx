import '@suite-common/test-utils/globalOverrides';

import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { type DesktopAnalyticsDep } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { messages } from '@suite/intl';
import { openModal } from '@suite/modal';
import { type GotoThunkDeps } from '@suite/router';
import { mockSuiteRouterHistory } from '@suite/router/mocks';
import { mockStakingQueryClient, mockStakingServices } from '@suite-common/earn-staking/mocks';
import {
    type StakingPosition,
    type StakingProductDescriptor,
    stakingProviderIdSchema,
} from '@suite-common/earn-staking-common';
import {
    mockStakingProductDescriptor,
    mockStakingProductInfo,
} from '@suite-common/earn-staking-common/mocks';
import { Feature, type MessageSystemState } from '@suite-common/message-system';
import { mockNetworksServices } from '@suite-common/networks/mocks';
import { EarnFlow, EarnProvider } from '@suite-common/suite-types/src/staking';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type Account } from '@suite-common/wallet-types';
import { mock } from '@trezor/dependency-injection';
import { createMockDispatch } from '@trezor/redux-utils/mocks';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { type MockSuiteState } from '../../../../../../mocks/mockInitialAppState';
import {
    ADA,
    ZERO_BALANCES,
    adaProduct,
    amount,
    createEarnStakingTableState,
    messageSystemWithStakeOff,
    mockAccount,
    mockStakedPosition,
    products,
} from '../../../dashboard/staking/earnStakingTableTestState';
import { StakingPositionDetailBalanceCard } from '../StakingPositionDetailBalanceCard';
import { StakingPositionDetailProvider } from '../useStakingPositionDetail';

const NOTICE = '@earn/staking-position/provider-notice';
const CHANGE_PROVIDER_BUTTON = '@earn/staking-position/change-provider-button';
const STAKE_BUTTON = '@earn/staking-position/stake-button';
const UNSTAKE_BUTTON = '@earn/staking-position/unstake-button';
const OFFER = '@earn/staking-position/switch-provider-offer';

const NOT_EARNING = messages.TR_EARN_STAKING_DETAIL_NOT_EARNING_TITLE.defaultMessage;
const START_EARNING =
    messages.TR_EARN_STAKING_DETAIL_SWITCH_PROVIDER_TO_START_EARNING.defaultMessage;

const POOL_ID = 'pool1n0uxgs5qfk5n9xl7qvq9jt8zuu02cntrsjnjayjlqtejyffnemj';
const EXTERNAL_POOL_ID = 'pool1pu5jlj4q9w9jlxeu370a3c9myx47md5j5m2str0naunn2q3lkdy';
const STAKED = '100000000';

// The redelegation the update asks for is paid from the spendable balance.
const adaAccount = mockAccount({ symbol: ADA, descriptor: 'ADA', availableBalance: '5000000' });
const adaAccountWithoutSpendableBalance = mockAccount({ symbol: ADA, descriptor: 'ADA' });

const adaRetiredProduct = mockStakingProductDescriptor({
    networkSymbol: ADA,
    providerId: stakingProviderIdSchema.parse('fivebinaries'),
    type: 'native',
    operations: ['unstake', 'claim', 'vote'],
    options: [],
    consentKey: null,
    messageSystemFeatures: {},
});

const adaExternalProduct = mockStakingProductDescriptor({
    networkSymbol: ADA,
    providerId: stakingProviderIdSchema.parse('external'),
    type: 'native',
    operations: ['unstake', 'claim', 'vote'],
    options: [],
    consentKey: null,
    messageSystemFeatures: {},
});

const delegation = (
    descriptor: StakingProductDescriptor,
    poolId: string | null,
    overrides: Partial<StakingPosition> = {},
) =>
    mockStakedPosition(descriptor.id, STAKED, {
        lockup: 'liquid',
        balances: { ...ZERO_BALANCES, staked: amount(STAKED) },
        targets:
            poolId === null
                ? []
                : [{ address: poolId, providerId: descriptor.providerId, amount: amount(STAKED) }],
        operations: ['unstake', 'vote'],
        details: { kind: 'cardano-delegation', poolId, drep: null, vote: null },
        ...overrides,
    });

const retiredPosition = (overrides: Partial<StakingPosition> = {}) =>
    delegation(adaRetiredProduct, POOL_ID, {
        warnings: [{ code: 'outdated-provider', providerId: adaRetiredProduct.providerId }],
        ...overrides,
    });

const externalPosition = () => delegation(adaExternalProduct, EXTERNAL_POOL_ID);

// A registered stake key that delegates to no pool belongs to the external product.
const noPoolPosition = (overrides: Partial<StakingPosition> = {}) =>
    delegation(adaExternalProduct, null, {
        warnings: [{ code: 'no-stake-pool' }],
        ...overrides,
    });

type RenderParams = {
    account?: Account;
    descriptor?: StakingProductDescriptor;
    position: StakingPosition;
    messageSystem?: MessageSystemState;
    offeredRate?: number | null;
};

const renderBalanceCard = ({
    account = adaAccount,
    descriptor = adaRetiredProduct,
    position,
    messageSystem,
    offeredRate = 3.2,
}: RenderParams) => {
    const initialState: MockSuiteState = createEarnStakingTableState({
        accounts: [account],
        positions: { [account.key]: [position] },
        descriptors: [...products, adaRetiredProduct, adaExternalProduct],
        messageSystem,
    });
    const { services, extra } = createTestCompositionRoot<
        { services: DesktopAnalyticsDep & GotoThunkDeps['services'] },
        MockSuiteState
    >({
        preloadedState: initialState,
        reducer: (state = initialState) => state,
        services: () => ({
            analytics: mockDesktopAnalytics(mock<DesktopAnalyticsDep['analytics']['report']>()),
            suiteRouterHistory: mockSuiteRouterHistory(),
        }),
    });
    const { actions, dispatch } = createMockDispatch({ getState: services.store.getState, extra });

    // The offered rate belongs to the product the network stakes on, not to the delegated one.
    const queryClient = mockStakingQueryClient({
        productInfo: { [adaProduct.id]: mockStakingProductInfo({ rate: offeredRate }) },
    });

    renderWithProviders(
        {
            ...services,
            store: { ...services.store, dispatch },
            staking: mockStakingServices(),
            networks: mockNetworksServices(),
        },
        <StakingPositionDetailProvider account={account} descriptor={descriptor}>
            <StakingPositionDetailBalanceCard />
        </StakingPositionDetailProvider>,
        { queryClient },
    );

    return { actions };
};

describe('Cardano provider update', () => {
    it('warns that a retired provider pays nothing and offers to change it', async () => {
        const { actions } = renderBalanceCard({ position: retiredPosition() });

        const notice = screen.getByTestId(NOTICE);
        expect(notice).toHaveTextContent(NOT_EARNING);
        expect(notice).toHaveTextContent(
            messages.TR_EARN_STAKING_DETAIL_OUTDATED_PROVIDER_TEXT.defaultMessage,
        );

        expect(screen.queryByTestId(STAKE_BUTTON)).not.toBeInTheDocument();
        expect(screen.getByTestId(UNSTAKE_BUTTON)).toBeInTheDocument();

        const changeButton = screen.getByTestId(CHANGE_PROVIDER_BUTTON);
        expect(changeButton).toBeEnabled();

        await userEvent.click(changeButton);

        expect(actions).toContainEqual(
            openModal({
                type: 'earn-in-a-nutshell',
                flow: EarnFlow.UpdateProvider,
                provider: EarnProvider.Everstake,
                account: adaAccount,
                analyticsStep: 'staking-dashboard',
            }),
        );
    });

    it('offers what the whole stake would start to earn with the offered provider', () => {
        renderBalanceCard({ position: retiredPosition() });

        const offer = screen.getByTestId(OFFER);
        expect(offer).toHaveTextContent(START_EARNING);
        expect(offer).toHaveTextContent(/Get 3\.2\s?% APY/);
        // 3.2 % of the 100 ADA delegated.
        expect(offer).toHaveTextContent(/\+3\.2(0)? ADA/);
    });

    it('warns that a stake key without a pool delegates nowhere', () => {
        renderBalanceCard({ descriptor: adaExternalProduct, position: noPoolPosition() });

        const notice = screen.getByTestId(NOTICE);
        expect(notice).toHaveTextContent(NOT_EARNING);
        expect(notice).toHaveTextContent(/isn't delegated to an active staking pool/);
        expect(screen.getByTestId(CHANGE_PROVIDER_BUTTON)).toBeEnabled();
        expect(screen.getByTestId(OFFER)).toHaveTextContent(START_EARNING);
    });

    it('informs a delegation to a pool outside Suite and offers what it would earn instead', () => {
        renderBalanceCard({ descriptor: adaExternalProduct, position: externalPosition() });

        const notice = screen.getByTestId(NOTICE);
        expect(notice).toHaveTextContent(
            messages.TR_EARN_STAKING_DETAIL_EXTERNAL_PROVIDER_TITLE.defaultMessage,
        );
        expect(notice).not.toHaveTextContent(NOT_EARNING);
        expect(screen.getByTestId(CHANGE_PROVIDER_BUTTON)).toBeEnabled();

        const offer = screen.getByTestId(OFFER);
        expect(offer).toHaveTextContent('Switch provider to earn with Everstake');
        // It earns already, so the amount is no gain on top of it.
        expect(offer).not.toHaveTextContent('+');
    });

    it('keeps the stake key without a pool warned while the promotion is switched off', () => {
        renderBalanceCard({
            descriptor: adaExternalProduct,
            position: noPoolPosition(),
            messageSystem: messageSystemWithStakeOff(Feature.banners.staking.ada.newProvider),
        });

        expect(screen.getByTestId(NOTICE)).toHaveTextContent(NOT_EARNING);
    });

    it('offers no update of a retired provider while the promotion is switched off', () => {
        renderBalanceCard({
            position: retiredPosition(),
            messageSystem: messageSystemWithStakeOff(Feature.banners.staking.ada.newProvider),
        });

        expect(screen.queryByTestId(NOTICE)).not.toBeInTheDocument();
        expect(screen.queryByTestId(CHANGE_PROVIDER_BUTTON)).not.toBeInTheDocument();
        expect(screen.queryByTestId(OFFER)).not.toBeInTheDocument();
    });

    it('turns the change off with its reason while the stake is switched off remotely', () => {
        renderBalanceCard({
            position: retiredPosition(),
            messageSystem: messageSystemWithStakeOff(Feature.stake.ada),
        });

        expect(screen.getByTestId(NOTICE)).toHaveTextContent(NOT_EARNING);
        expect(screen.getByTestId(CHANGE_PROVIDER_BUTTON)).toBeDisabled();
    });

    it('keeps the change of the provider without an offer while the offered rate is unknown', () => {
        renderBalanceCard({ position: retiredPosition(), offeredRate: null });

        expect(screen.getByTestId(CHANGE_PROVIDER_BUTTON)).toBeInTheDocument();
        expect(screen.queryByTestId(OFFER)).not.toBeInTheDocument();
    });

    it.each([
        [
            'a delegation to the offered provider',
            () =>
                renderBalanceCard({
                    descriptor: adaProduct,
                    position: delegation(adaProduct, POOL_ID, {
                        operations: ['unstake', 'claim', 'vote'],
                    }),
                }),
        ],
        [
            'a transaction is pending',
            () =>
                renderBalanceCard({
                    position: retiredPosition({
                        operations: ['vote'],
                        pendingTransactions: [{ txid: 'stake-txid', operation: 'stake' }],
                    }),
                }),
        ],
        [
            'an account without a spendable balance to pay the update',
            () =>
                renderBalanceCard({
                    account: adaAccountWithoutSpendableBalance,
                    position: retiredPosition({
                        balances: {
                            ...ZERO_BALANCES,
                            staked: amount(STAKED),
                            rewards: amount('1000000'),
                        },
                    }),
                }),
        ],
        [
            'a stake key without a pool and without a spendable balance',
            () =>
                renderBalanceCard({
                    account: adaAccountWithoutSpendableBalance,
                    descriptor: adaExternalProduct,
                    position: noPoolPosition(),
                }),
        ],
    ])('only unstakes for %s', (_, render) => {
        render();

        expect(screen.queryByTestId(NOTICE)).not.toBeInTheDocument();
        expect(screen.queryByTestId(CHANGE_PROVIDER_BUTTON)).not.toBeInTheDocument();
        expect(screen.queryByTestId(OFFER)).not.toBeInTheDocument();
        expect(screen.getByTestId(UNSTAKE_BUTTON)).toBeInTheDocument();
    });
});
