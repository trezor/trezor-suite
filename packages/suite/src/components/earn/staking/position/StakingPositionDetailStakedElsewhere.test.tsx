import '@suite-common/test-utils/globalOverrides';

import { screen, within } from '@testing-library/react';

import { messages } from '@suite/intl';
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
import { mockNetworksServices } from '@suite-common/networks/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type Account } from '@suite-common/wallet-types';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { StakingPositionDetailBalanceCard } from './StakingPositionDetailBalanceCard';
import { StakingPositionDetailStakedElsewhereBanner } from './StakingPositionDetailStakedElsewhereBanner';
import { StakingPositionDetailStakedElsewhereCard } from './StakingPositionDetailStakedElsewhereCard';
import { StakingPositionDetailProvider } from './useStakingPositionDetail';
import { type MockSuiteState } from '../../../../../mocks/mockInitialAppState';
import {
    SOL,
    ZERO_BALANCES,
    amount,
    createEarnStakingTableState,
    mockAccount,
    mockStakedPosition,
    products,
    solProduct,
} from '../../dashboard/staking/earnStakingTableTestState';

const BANNER = '@earn/staking-position/staked-elsewhere-banner';
const CARD = '@earn/staking-position/staked-elsewhere-card';
const EARN_MORE = '@earn/staking-position/earn-more';
const STAKE_BUTTON = '@earn/staking-position/stake-button';
const BUY_BUTTON = '@earn/staking-position/buy-button';

const STAKED = messages.TR_EARN_STAKING_DETAIL_STAKED.defaultMessage;

const isBefore = (first: HTMLElement, second: HTMLElement) =>
    (first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;

const EIGHT_SOL = '8000000000';
const TEN_SOL = '10000000000';

const solAccount = mockAccount({ symbol: SOL, descriptor: 'SOL', availableBalance: TEN_SOL });
const poorSolAccount = mockAccount({ symbol: SOL, descriptor: 'SOL', availableBalance: '1000' });

const solExternalProduct = mockStakingProductDescriptor({
    networkSymbol: SOL,
    providerId: stakingProviderIdSchema.parse('external'),
    type: 'native',
    rewardsKind: 'expected',
    operations: [],
    options: [],
    consentKey: null,
    isCountedInAccountTotals: false,
});

const externalPosition = mockStakedPosition(solExternalProduct.id, EIGHT_SOL, {
    balances: { ...ZERO_BALANCES, staked: amount(EIGHT_SOL) },
    operations: [],
});
const offeredPosition = mockStakedPosition(solProduct.id, TEN_SOL, {
    operations: ['stake', 'unstake'],
});

type RenderParams = {
    account?: Account;
    descriptor?: StakingProductDescriptor;
    positions: readonly StakingPosition[];
    rate?: number | null;
};

const renderPage = ({
    account = solAccount,
    descriptor = solProduct,
    positions,
    rate = 5,
}: RenderParams) => {
    const initialState: MockSuiteState = createEarnStakingTableState({
        accounts: [account],
        descriptors: [...products, solExternalProduct],
        positions: { [account.key]: positions },
    });
    const { services } = createTestCompositionRoot<object, MockSuiteState>({
        preloadedState: initialState,
        reducer: (state = initialState) => state,
        services: () => ({}),
    });
    const queryClient = mockStakingQueryClient({
        productInfo: { [solProduct.id]: mockStakingProductInfo({ rate, targets: [] }) },
    });

    return renderWithProviders(
        { ...services, staking: mockStakingServices(), networks: mockNetworksServices() },
        <StakingPositionDetailProvider account={account} descriptor={descriptor}>
            <StakingPositionDetailStakedElsewhereBanner showFor="only-staked-elsewhere" />
            <StakingPositionDetailBalanceCard />
            <StakingPositionDetailStakedElsewhereCard />
            <StakingPositionDetailStakedElsewhereBanner showFor="also-staked-here" />
        </StakingPositionDetailProvider>,
        { queryClient },
    );
};

describe('the staked-elsewhere state of the staking position page', () => {
    it('tells of the stake outside Suite and offers to stake here instead of the balance', () => {
        renderPage({ positions: [externalPosition] });

        const banner = screen.getByTestId(BANNER);
        expect(banner).toHaveTextContent(
            messages.TR_EARN_STAKING_DETAIL_STAKED_ELSEWHERE_TITLE.defaultMessage,
        );
        expect(banner).toHaveTextContent(/8(\.0+)?\sSOL.*is currently staked elsewhere/);

        const card = screen.getByTestId(CARD);
        expect(isBefore(banner, card)).toBe(true);
        expect(card).toHaveTextContent(/Earn 5(\.0+)?% APY in Trezor/);
        expect(card).toHaveTextContent(
            messages.TR_EARN_STAKING_DETAIL_PROMO_FEATURE_SECURITY.defaultMessage,
        );
        expect(within(card).getByTestId(STAKE_BUTTON)).toBeEnabled();
        expect(within(card).getByTestId(STAKE_BUTTON)).toHaveTextContent(
            messages.TR_STAKE_STAKE.defaultMessage,
        );

        expect(screen.queryByText(STAKED)).not.toBeInTheDocument();
    });

    it('estimates a year of rewards on the balance the account could stake', () => {
        renderPage({ positions: [externalPosition] });

        const earnMore = screen.getByTestId(EARN_MORE);
        expect(earnMore).toHaveTextContent(
            messages.TR_EARN_STAKING_DETAIL_EARN_MORE_TITLE.defaultMessage,
        );
        expect(earnMore).toHaveTextContent(/10(\.0+)?\sSOL available/);
        expect(earnMore).toHaveTextContent(/\+0\.50*\sSOL/);
    });

    it('titles the offer without a rate and estimates nothing while the product has none', () => {
        renderPage({ positions: [externalPosition], rate: null });

        expect(screen.getByTestId(CARD)).toHaveTextContent(
            messages.TR_EARN_STAKING_DETAIL_PROMO_TITLE_WITHOUT_RATE.defaultMessage,
        );
        expect(screen.queryByTestId(EARN_MORE)).not.toBeInTheDocument();
    });

    it('offers to buy when the balance is below the minimum stake', () => {
        renderPage({ account: poorSolAccount, positions: [externalPosition] });

        const card = screen.getByTestId(CARD);
        expect(within(card).getByTestId(BUY_BUTTON)).toBeInTheDocument();
        expect(within(card).queryByTestId(STAKE_BUTTON)).not.toBeInTheDocument();
    });

    it('keeps the balance and puts the notice below it when the account stakes here too', () => {
        renderPage({ positions: [offeredPosition, externalPosition] });

        // A single match: the notice shows in one of its two places only.
        expect(isBefore(screen.getByText(STAKED), screen.getByTestId(BANNER))).toBe(true);
        expect(screen.queryByTestId(CARD)).not.toBeInTheDocument();
    });

    it('shows only the balance without a stake outside Suite', () => {
        renderPage({ positions: [] });

        expect(screen.getByText(STAKED)).toBeInTheDocument();
        expect(screen.queryByTestId(BANNER)).not.toBeInTheDocument();
        expect(screen.queryByTestId(CARD)).not.toBeInTheDocument();
    });

    it('shows neither on the page of the outside product, whose balance is that stake', () => {
        renderPage({ descriptor: solExternalProduct, positions: [externalPosition] });

        expect(screen.getByText(STAKED)).toBeInTheDocument();
        expect(screen.queryByTestId(BANNER)).not.toBeInTheDocument();
        expect(screen.queryByTestId(CARD)).not.toBeInTheDocument();
    });
});
