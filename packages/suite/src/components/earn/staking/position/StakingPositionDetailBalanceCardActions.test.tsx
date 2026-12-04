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
import { Feature, type MessageSystemState } from '@suite-common/message-system';
import { mockNetworksServices } from '@suite-common/networks/mocks';
import { EarnFlow, EarnProvider } from '@suite-common/suite-types/src/staking';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { getTradingPrefilledFromAccountData, tradingActions } from '@suite-common/trading';
import { type Account } from '@suite-common/wallet-types';
import { mock } from '@trezor/dependency-injection';
import { createMockDispatch } from '@trezor/redux-utils/mocks';
import { type VersionArray } from '@trezor/utils';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { StakingPositionDetailBalanceCardActions } from './StakingPositionDetailBalanceCardActions';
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
    messageSystemWithStakeOff,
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

const stakeEvent = (networkSymbol: string) => ({
    type: events.stakingStakeEvent.name,
    payload: { action: 'continue', step: 'staking-dashboard', networkSymbol },
});

const unstakeEvent = (networkSymbol: string) => ({
    type: events.stakingUnstakeEvent.name,
    payload: { action: 'continue', step: 'staking-dashboard', networkSymbol },
});

type RenderParams = {
    account: Account;
    descriptor: StakingProductDescriptor;
    position: StakingPosition | null;
    messageSystem?: MessageSystemState;
    firmware?: VersionArray;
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
            <StakingPositionDetailBalanceCardActions />
        </StakingPositionDetailProvider>,
    );

    return { ...view, actions, report };
};

describe('StakingPositionDetailBalanceCardActions', () => {
    describe('Ethereum', () => {
        it('offers the first stake and keeps the unstake off without a position', async () => {
            const { actions, report } = renderActions({
                account: ethAccount,
                descriptor: ethProduct,
                position: null,
            });

            const stakeButton = screen.getByTestId(STAKE_BUTTON);
            expect(stakeButton).toHaveTextContent(STAKE_NOW);
            expect(stakeButton).toBeEnabled();
            expect(screen.getByTestId(UNSTAKE_BUTTON)).toBeDisabled();

            await userEvent.click(stakeButton);

            expect(actions).toContainEqual(
                openModal({
                    type: 'earn-in-a-nutshell',
                    flow: EarnFlow.Stake,
                    provider: EarnProvider.Everstake,
                    account: ethAccount,
                    analyticsStep: 'staking-dashboard',
                }),
            );
            expect(report).not.toHaveBeenCalled();
        });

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

        it('disables the unstake while the position withholds it for a pending transaction', () => {
            renderActions({
                account: ethAccount,
                descriptor: ethProduct,
                position: stakedEthPosition({
                    operations: ['stake'],
                    pendingTransactions: [{ txid: 'stake-txid', operation: 'stake' }],
                }),
            });

            expect(screen.getByTestId(STAKE_BUTTON)).toBeEnabled();
            expect(screen.getByTestId(UNSTAKE_BUTTON)).toBeDisabled();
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
                    from: 'dashboard/staking-dashboard',
                    networkSymbol: 'eth',
                },
            });
        });

        it('offers to buy instead of the first stake below the minimum stake', () => {
            renderActions({ account: poorEthAccount, descriptor: ethProduct, position: null });

            expect(screen.queryByTestId(STAKE_BUTTON)).not.toBeInTheDocument();
            expect(screen.getByTestId(BUY_BUTTON)).toBeInTheDocument();
        });

        it('disables the stake when the message system switches it off', () => {
            renderActions({
                account: ethAccount,
                descriptor: ethProduct,
                position: stakedEthPosition(),
                messageSystem: messageSystemWithStakeOff(Feature.stake.eth),
            });

            expect(screen.getByTestId(STAKE_BUTTON)).toBeDisabled();
            expect(screen.getByTestId(UNSTAKE_BUTTON)).toBeEnabled();
        });
    });

    describe('Cardano', () => {
        it('offers only the first stake without a position', () => {
            renderActions({ account: adaAccount, descriptor: adaProduct, position: null });

            expect(screen.getByTestId(STAKE_BUTTON)).toHaveTextContent(STAKE_NOW);
            expect(screen.queryByTestId(UNSTAKE_BUTTON)).not.toBeInTheDocument();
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

        it('disables the unstake until the voting rights are delegated', () => {
            renderActions({
                account: adaAccount,
                descriptor: adaProduct,
                position: mockStakedPosition(adaProduct.id, '100000000', {
                    lockup: 'liquid',
                    operations: ['vote'],
                    warnings: [{ code: 'missing-drep' }],
                }),
            });

            expect(screen.getByTestId(UNSTAKE_BUTTON)).toBeDisabled();
        });
    });

    it('says why the unstake is off while nothing is staked', async () => {
        renderActions({ account: ethAccount, descriptor: ethProduct, position: null });

        const unstakeButton = screen.getByTestId(UNSTAKE_BUTTON);
        expect(unstakeButton).toBeDisabled();

        await userEvent.hover(unstakeButton);

        expect(
            await screen.findByText(
                messages.TR_EARN_STAKING_DETAIL_NOTHING_TO_UNSTAKE.defaultMessage,
            ),
        ).toBeInTheDocument();
    });

    describe('Tron', () => {
        it('opens the staking intro for the first stake', async () => {
            const { actions, report } = renderActions({
                account: trxAccount,
                descriptor: trxProduct,
                position: null,
            });

            await userEvent.click(screen.getByTestId(STAKE_BUTTON));

            expect(actions).toContainEqual(
                openModal({
                    type: 'tron-stake-in-a-nutshell',
                    actionType: 'continue',
                    account: trxAccount,
                }),
            );
            expect(report).toHaveBeenCalledWith(stakeEvent('trx'));
        });

        it('goes to the stake and unstake pages of a staked position', async () => {
            const { report } = renderActions({
                account: trxAccount,
                descriptor: trxProduct,
                position: stakedTrxPosition(),
            });

            await userEvent.click(screen.getByTestId(STAKE_BUTTON));
            await userEvent.click(screen.getByTestId(UNSTAKE_BUTTON));

            expect(report).toHaveBeenCalledWith(stakeEvent('trx'));
            expect(report).toHaveBeenCalledWith(unstakeEvent('trx'));
        });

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
