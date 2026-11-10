import '@suite-common/test-utils/globalOverrides';

import { type ReactNode } from 'react';

import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { openModal } from '@suite/modal';
import { type SuiteRouterHistoryDep } from '@suite/router';
import { mockSuiteRouterHistory } from '@suite/router/mocks';
import { mockStakingServices } from '@suite-common/earn-staking/mocks';
import {
    type StakingProductDescriptor,
    stakingProviderIdSchema,
} from '@suite-common/earn-staking-common';
import { mockStakingProductDescriptor } from '@suite-common/earn-staking-common/mocks';
import { mockNetworksServices } from '@suite-common/networks/mocks';
import { EarnFlow, EarnProvider } from '@suite-common/suite-types/src/staking';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type Account } from '@suite-common/wallet-types';
import { createMockDispatch } from '@trezor/redux-utils/mocks';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { StakingPositionDetailPageHeader } from './StakingPositionDetailPageHeader';
import { type MockSuiteState } from '../../../../../mocks/mockInitialAppState';
import {
    ADA,
    ETH,
    TRX,
    createEarnStakingTableState,
    ethProduct,
    mockAccount,
    trxProduct,
} from '../../dashboard/staking/earnStakingTableTestState';

const HOW_IT_WORKS = '@earn/staking-position/page-header/how-it-works-button';

let mockRoute: { account?: Account; descriptor: StakingProductDescriptor | null };

// The route is the page's business; the header only reads what it resolves to.
jest.mock('./useStakingRouteProductDescriptor', () => ({
    useStakingRouteProductDescriptor: () => mockRoute,
}));
type EarnAccountPageHeaderProps = { actions?: ReactNode };

// The shared layout draws the account; the test asks only which action the header puts in it.
jest.mock('#src/components/earn/common/EarnAccountPageHeader', () => ({
    EarnAccountPageHeader: ({ actions }: EarnAccountPageHeaderProps) => actions ?? null,
}));

const ethAccount = mockAccount({ symbol: ETH, descriptor: 'ETH' });
const trxAccount = mockAccount({ symbol: TRX, descriptor: 'TRX' });
const adaAccount = mockAccount({ symbol: ADA, descriptor: 'ADA' });

const adaExternalProduct = mockStakingProductDescriptor({
    networkSymbol: ADA,
    networkType: 'cardano',
    providerId: stakingProviderIdSchema.parse('external'),
    type: 'native',
});

const renderHeader = (account: Account, descriptor: StakingProductDescriptor | null) => {
    mockRoute = { account, descriptor };

    const initialState: MockSuiteState = createEarnStakingTableState({ accounts: [account] });
    const { services, extra } = createTestCompositionRoot<
        { services: SuiteRouterHistoryDep },
        MockSuiteState
    >({
        preloadedState: initialState,
        reducer: (state = initialState) => state,
        services: () => ({ suiteRouterHistory: mockSuiteRouterHistory() }),
    });
    const { actions, dispatch } = createMockDispatch({ getState: services.store.getState, extra });

    renderWithProviders(
        {
            ...services,
            store: { ...services.store, dispatch },
            staking: mockStakingServices(),
            networks: mockNetworksServices(),
        },
        <StakingPositionDetailPageHeader />,
    );

    return { actions };
};

describe('StakingPositionDetailPageHeader', () => {
    it('explains staking with its provider as information only, without the stake flow', async () => {
        const { actions } = renderHeader(ethAccount, ethProduct);

        await userEvent.click(screen.getByTestId(HOW_IT_WORKS));

        expect(actions).toContainEqual(
            openModal({
                type: 'earn-in-a-nutshell',
                flow: EarnFlow.Stake,
                provider: EarnProvider.Everstake,
                account: ethAccount,
                analyticsStep: 'staking-position',
                actionType: 'close',
            }),
        );
    });

    it('explains Tron staking with its own introduction', async () => {
        const { actions } = renderHeader(trxAccount, trxProduct);

        await userEvent.click(screen.getByTestId(HOW_IT_WORKS));

        expect(actions).toContainEqual(
            openModal({
                type: 'tron-stake-in-a-nutshell',
                actionType: 'close',
                account: trxAccount,
            }),
        );
    });

    it('explains nothing of a product Suite does not stake with', () => {
        renderHeader(adaAccount, adaExternalProduct);

        expect(screen.queryByTestId(HOW_IT_WORKS)).not.toBeInTheDocument();
    });

    // The route resolves no product for one of another network than the account.
    it('explains nothing without a product to show', () => {
        renderHeader(adaAccount, null);

        expect(screen.queryByTestId(HOW_IT_WORKS)).not.toBeInTheDocument();
    });
});
