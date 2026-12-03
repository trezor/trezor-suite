import '@suite-common/test-utils/globalOverrides';

import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { type DesktopAnalyticsDep, events } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { messages } from '@suite/intl';
import { openModal } from '@suite/modal';
import { type GotoThunkDeps } from '@suite/router';
import { mockSuiteRouterHistory } from '@suite/router/mocks';
import { mockStakingQueryClient, mockStakingServices } from '@suite-common/earn-staking/mocks';
import { type StakingProductDescriptor } from '@suite-common/earn-staking-common';
import { mockStakingProductInfo } from '@suite-common/earn-staking-common/mocks';
import { Feature, type MessageSystemState } from '@suite-common/message-system';
import { mockNetworksServices } from '@suite-common/networks/mocks';
import { EarnFlow, EarnProvider } from '@suite-common/suite-types/src/staking';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type Account } from '@suite-common/wallet-types';
import { mock } from '@trezor/dependency-injection';
import { createMockDispatch } from '@trezor/redux-utils/mocks';
import { type VersionArray } from '@trezor/utils';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { EmptyStakingCard } from './EmptyStakingCard';
import { type MockSuiteState } from '../../../../../../mocks/mockInitialAppState';
import {
    ETH,
    TRX,
    createEarnStakingTableState,
    ethProduct,
    messageSystemWithStakeOff,
    mockAccount,
    trxProduct,
} from '../../../dashboard/staking/earnStakingTableTestState';
import { StakingPositionDetailProvider } from '../useStakingPositionDetail';

const CARD = '@wallet/staking/empty-card';
const START_STAKING_BUTTON = '@wallet/staking/empty-card/start-staking-button';

const ethAccount = mockAccount({
    symbol: ETH,
    descriptor: 'ETH',
    availableBalance: '1000000000000000000',
});
const trxAccount = mockAccount({ symbol: TRX, descriptor: 'TRX', availableBalance: '100000000' });

type RenderParams = {
    account: Account;
    descriptor: StakingProductDescriptor;
    firmware?: VersionArray;
    messageSystem?: MessageSystemState;
};

const renderCard = ({ account, descriptor, firmware, messageSystem }: RenderParams) => {
    const report = mock<DesktopAnalyticsDep['analytics']['report']>();
    const initialState: MockSuiteState = createEarnStakingTableState({
        accounts: [account],
        firmware,
        messageSystem,
    });
    const { services, extra } = createTestCompositionRoot<
        { services: DesktopAnalyticsDep & GotoThunkDeps['services'] },
        MockSuiteState
    >({
        preloadedState: initialState,
        reducer: (state = initialState) => state,
        services: () => ({
            analytics: mockDesktopAnalytics(report),
            suiteRouterHistory: mockSuiteRouterHistory(),
        }),
    });
    const { actions, dispatch } = createMockDispatch({ getState: services.store.getState, extra });

    renderWithProviders(
        {
            ...services,
            store: { ...services.store, dispatch },
            staking: mockStakingServices(),
            networks: mockNetworksServices(),
        },
        <StakingPositionDetailProvider account={account} descriptor={descriptor}>
            <EmptyStakingCard />
        </StakingPositionDetailProvider>,
        {
            queryClient: mockStakingQueryClient({
                productInfo: { [descriptor.id]: mockStakingProductInfo({ rate: 4 }) },
            }),
        },
    );

    return { actions, report };
};

describe('EmptyStakingCard', () => {
    it('opens the stake flow of the product at its provider', async () => {
        const { actions } = renderCard({ account: ethAccount, descriptor: ethProduct });

        expect(screen.getByTestId(CARD)).toHaveTextContent(/APY/);

        await userEvent.click(screen.getByTestId(START_STAKING_BUTTON));

        expect(actions).toContainEqual(
            openModal({
                type: 'earn-in-a-nutshell',
                flow: EarnFlow.Stake,
                provider: EarnProvider.Everstake,
                account: ethAccount,
                analyticsStep: 'staking-position',
            }),
        );
    });

    it('opens the Tron stake flow from the minimum firmware', async () => {
        const { actions, report } = renderCard({ account: trxAccount, descriptor: trxProduct });

        expect(screen.getByTestId(CARD)).toHaveTextContent(/APR/);

        await userEvent.click(screen.getByTestId(START_STAKING_BUTTON));

        expect(actions).toContainEqual(
            openModal({
                type: 'tron-stake-in-a-nutshell',
                actionType: 'continue',
                account: trxAccount,
            }),
        );
        expect(report).toHaveBeenCalledWith({
            type: events.stakingStakeEvent.name,
            payload: { action: 'continue', step: 'staking-position', networkSymbol: 'trx' },
        });
        expect(
            screen.queryByText(
                messages.TR_TURN_ON_SECURE_SYNC_FW_UPDATE_MODAL_HEADING.defaultMessage,
            ),
        ).not.toBeInTheDocument();
    });

    it('asks for a firmware update below the minimum firmware instead of opening the flow', async () => {
        const { report } = renderCard({
            account: trxAccount,
            descriptor: trxProduct,
            firmware: [2, 12, 1],
        });

        const startStakingButton = screen.getByTestId(START_STAKING_BUTTON);
        expect(startStakingButton).toBeEnabled();

        await userEvent.click(startStakingButton);

        expect(
            screen.getByText(
                messages.TR_TURN_ON_SECURE_SYNC_FW_UPDATE_MODAL_HEADING.defaultMessage,
            ),
        ).toBeInTheDocument();
        expect(report).not.toHaveBeenCalled();
    });

    it('holds the start back while the message system switches the stake off', () => {
        renderCard({
            account: trxAccount,
            descriptor: trxProduct,
            messageSystem: messageSystemWithStakeOff(Feature.stake.trx),
        });

        expect(screen.getByTestId(START_STAKING_BUTTON)).toBeDisabled();
    });
});
