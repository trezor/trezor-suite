import '@suite-common/test-utils/globalOverrides';

import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { type DesktopAnalyticsDep, events } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { messages } from '@suite/intl';
import { openModal } from '@suite/modal';
import { type GotoThunkDeps, gotoThunk } from '@suite/router';
import { mockSuiteRouterHistory } from '@suite/router/mocks';
import { mockStakingServices } from '@suite-common/earn-staking/mocks';
import {
    type StakingPosition,
    type StakingProductDescriptor,
} from '@suite-common/earn-staking-common';
import { type MessageSystemState } from '@suite-common/message-system';
import { mockNetworksServices } from '@suite-common/networks/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { getTradingPrefilledFromAccountData, tradingActions } from '@suite-common/trading';
import { type Account } from '@suite-common/wallet-types';
import { mock } from '@trezor/dependency-injection';
import { createMockDispatch } from '@trezor/redux-utils/mocks';
import { type VersionArray } from '@trezor/utils';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { StakingPositionDetailBalanceCardActions } from './StakingPositionDetailBalanceCardActions';
import { useCardanoProviderUpdate } from './cardano/useCardanoProviderUpdate';
import { StakingPositionDetailProvider } from './useStakingPositionDetail';
import { type MockSuiteState } from '../../../../../mocks/mockInitialAppState';
import {
    ADA,
    ETH,
    TRX,
    ZERO_BALANCES,
    adaProduct,
    amount,
    createEarnStakingTableState,
    ethProduct,
    mockAccount,
    mockStakedPosition,
    trxProduct,
} from '../../dashboard/staking/earnStakingTableTestState';

const STAKE_BUTTON = '@earn/staking-position/stake-button';
const BUY_BUTTON = '@earn/staking-position/buy-button';
const UNSTAKE_BUTTON = '@earn/staking-position/unstake-button';

const STAKE_NOW = messages.TR_EARN_STAKING_DETAIL_STAKE_NOW.defaultMessage;
const STAKE_MORE = messages.TR_EARN_STAKING_DETAIL_STAKE_MORE.defaultMessage;

const ONE_ETH = '1000000000000000000';

// Every account holds more than its product's minimum stake unless a test says otherwise.
const ethAccount = mockAccount({ symbol: ETH, descriptor: 'ETH', availableBalance: ONE_ETH });
const adaAccount = mockAccount({ symbol: ADA, descriptor: 'ADA', availableBalance: '100000000' });
const trxAccount = mockAccount({ symbol: TRX, descriptor: 'TRX', availableBalance: '100000000' });
const poorEthAccount = mockAccount({
    symbol: ETH,
    descriptor: 'ETH',
    availableBalance: '10000000000000000',
});

const sun = (trx: number) => amount(String(trx * 1_000_000));

const stakedEthPosition = (overrides: Partial<StakingPosition> = {}) =>
    mockStakedPosition(ethProduct.id, ONE_ETH, {
        operations: ['stake', 'unstake'],
        ...overrides,
    });

const stakedTrxPosition = (overrides: Partial<StakingPosition> = {}) =>
    mockStakedPosition(trxProduct.id, String(100 * 1_000_000), {
        balances: { ...ZERO_BALANCES, staked: sun(100) },
        operations: ['stake', 'unstake', 'vote'],
        ...overrides,
    });

const unstakeEvent = (networkSymbol: string) => ({
    type: events.stakingUnstakeEvent.name,
    payload: { action: 'continue', step: 'staking-position', networkSymbol },
});

type RenderParams = {
    account: Account;
    descriptor: StakingProductDescriptor;
    position: StakingPosition | null;
    messageSystem?: MessageSystemState;
    firmware?: VersionArray;
};

// The balance card resolves the Cardano provider update for the actions; the test stands in for it.
const Actions = () => {
    const providerUpdate = useCardanoProviderUpdate();

    return <StakingPositionDetailBalanceCardActions providerUpdate={providerUpdate} />;
};

const renderActions = ({
    account,
    descriptor,
    position,
    messageSystem,
    firmware,
}: RenderParams) => {
    const report = mock<DesktopAnalyticsDep['analytics']['report']>();
    const initialState: MockSuiteState = createEarnStakingTableState({
        accounts: [account],
        positions: { [account.key]: position === null ? [] : [position] },
        messageSystem,
        firmware,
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

    const view = renderWithProviders(
        {
            ...services,
            store: { ...services.store, dispatch },
            staking: mockStakingServices(),
            networks: mockNetworksServices(),
        },
        <StakingPositionDetailProvider account={account} descriptor={descriptor}>
            <Actions />
        </StakingPositionDetailProvider>,
    );

    return { ...view, actions, report };
};

describe('StakingPositionDetailBalanceCardActions', () => {
    describe('Ethereum', () => {
        it('offers more stake and the unstake of a staked position', async () => {
            const { actions, report } = renderActions({
                account: ethAccount,
                descriptor: ethProduct,
                position: stakedEthPosition(),
            });

            expect(screen.getByTestId(STAKE_BUTTON)).toHaveTextContent(STAKE_MORE);

            const unstakeButton = screen.getByTestId(UNSTAKE_BUTTON);
            expect(unstakeButton).toBeEnabled();

            await userEvent.click(unstakeButton);

            expect(actions).toContainEqual(
                openModal({ type: 'unstake', accountKey: ethAccount.key }),
            );
            expect(report).toHaveBeenCalledWith(unstakeEvent('eth'));
        });

        it('offers to buy instead of staking more below the minimum stake', async () => {
            const { actions, report } = renderActions({
                account: poorEthAccount,
                descriptor: ethProduct,
                position: stakedEthPosition(),
            });

            expect(screen.queryByTestId(STAKE_BUTTON)).not.toBeInTheDocument();
            expect(screen.getByTestId(UNSTAKE_BUTTON)).toBeEnabled();

            await userEvent.click(screen.getByTestId(BUY_BUTTON));

            expect(actions).toContainEqual(
                tradingActions.setTradingFromPrefilledAccount(
                    getTradingPrefilledFromAccountData(poorEthAccount),
                ),
            );
            expect(report).toHaveBeenCalledWith({
                type: events.tradeNavigateEvent.name,
                payload: {
                    action: 'navigate',
                    type: 'buy',
                    from: 'staking-position',
                    networkSymbol: 'eth',
                },
            });
        });
    });

    describe('Ethereum, short of what the stake needs around it', () => {
        it('offers to buy with the minimum stake in hand but not the withdrawal minimum beside it', () => {
            renderActions({
                account: mockAccount({
                    symbol: ETH,
                    descriptor: 'ETH',
                    availableBalance: '105000000000000000',
                }),
                descriptor: ethProduct,
                position: stakedEthPosition(),
            });

            expect(screen.queryByTestId(STAKE_BUTTON)).not.toBeInTheDocument();
            expect(screen.getByTestId(BUY_BUTTON)).toBeInTheDocument();
        });
    });

    describe('Cardano', () => {
        it('lets a registered key with no balance deregister, to reclaim its deposit', async () => {
            const { actions } = renderActions({
                account: mockAccount({ symbol: ADA, descriptor: 'ADA', availableBalance: '0' }),
                descriptor: adaProduct,
                position: mockStakedPosition(adaProduct.id, '0', {
                    lockup: 'liquid',
                    operations: ['unstake', 'vote'],
                }),
            });

            const unstakeButton = screen.getByTestId(UNSTAKE_BUTTON);
            expect(unstakeButton).toBeEnabled();

            await userEvent.click(unstakeButton);

            expect(actions).toContainEqual(
                openModal({ type: 'unstake', accountKey: adaAccount.key }),
            );
        });

        it('offers only the unstake of a delegation', async () => {
            const { actions, report } = renderActions({
                account: adaAccount,
                descriptor: adaProduct,
                position: mockStakedPosition(adaProduct.id, '100000000', {
                    lockup: 'liquid',
                    operations: ['unstake', 'claim', 'vote'],
                }),
            });

            expect(screen.queryByTestId(STAKE_BUTTON)).not.toBeInTheDocument();

            const unstakeButton = screen.getByTestId(UNSTAKE_BUTTON);
            expect(unstakeButton).toBeEnabled();

            await userEvent.click(unstakeButton);

            expect(actions).toContainEqual(
                openModal({ type: 'unstake', accountKey: adaAccount.key }),
            );
            expect(report).toHaveBeenCalledWith(unstakeEvent('ada'));
        });
    });

    describe('Tron', () => {
        it('goes straight to the stake page once the account staked before, even with nothing frozen now', async () => {
            const { actions } = renderActions({
                account: trxAccount,
                descriptor: trxProduct,
                position: mockStakedPosition(trxProduct.id, '0', {
                    balances: { ...ZERO_BALANCES, unstaking: sun(100) },
                    unlocks: [{ amount: sun(100), availableAt: null }],
                    operations: ['stake'],
                }),
            });

            const stakeButton = screen.getByTestId(STAKE_BUTTON);
            expect(stakeButton).toHaveTextContent(STAKE_NOW);

            await userEvent.click(stakeButton);

            expect(actions).toContainEqual(
                expect.objectContaining({
                    type: gotoThunk.pending.type,
                    meta: expect.objectContaining({
                        arg: expect.objectContaining({ routeName: 'earn-tron-stake' }),
                    }),
                }),
            );
            expect(actions).not.toContainEqual(
                expect.objectContaining({
                    payload: expect.objectContaining({ type: 'tron-stake-in-a-nutshell' }),
                }),
            );
        });

        it('asks for a firmware update below the minimum firmware instead of opening the flow', async () => {
            const { report } = renderActions({
                account: trxAccount,
                descriptor: trxProduct,
                position: stakedTrxPosition(),
                firmware: [2, 12, 1],
            });

            const stakeButton = screen.getByTestId(STAKE_BUTTON);
            expect(stakeButton).toBeEnabled();

            await userEvent.click(stakeButton);

            expect(
                screen.getByText(
                    messages.TR_TURN_ON_SECURE_SYNC_FW_UPDATE_MODAL_HEADING.defaultMessage,
                ),
            ).toBeInTheDocument();
            expect(report).not.toHaveBeenCalled();
        });
    });
});
