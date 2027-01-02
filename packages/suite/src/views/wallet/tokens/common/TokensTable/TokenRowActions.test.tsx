import '@suite-common/test-utils/globalOverrides';

import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { messages } from '@suite/intl';
import { mockSuiteRouterHistory } from '@suite/router/mocks';
import { mockNetworksServices } from '@suite-common/networks/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { TokenManagementAction } from '@suite-common/token-definitions';
import { getNetwork } from '@suite-common/wallet-config';
import { mockYieldVault } from '@suite-common/wallet-core/mocks';
import { mockAccountToken } from '@suite-common/wallet-types/mocks';

import {
    ETH,
    createEarnStakingTableState,
    mockAccount,
} from '#src/components/earn/dashboard/staking/earnStakingTableTestState';
import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { TokenRowActions } from './TokenRowActions';
import { type MockSuiteState } from '../../../../../../mocks/mockInitialAppState';

const vault = mockYieldVault();
const account = mockAccount({ symbol: ETH, descriptor: 'ETH' });
const token = mockAccountToken({ contract: vault.outputToken?.address, balance: '1' });

describe('TokenRowActions', () => {
    it.each(['deposit', 'withdraw'])('asks to update an old firmware on %s', async flow => {
        const { services } = createTestCompositionRoot<void, MockSuiteState>({
            preloadedState: createEarnStakingTableState({
                accounts: [account],
                firmware: [2, 11, 0],
            }),
        });

        renderWithProviders(
            {
                ...services,
                analytics: mockDesktopAnalytics(jest.fn()),
                networks: mockNetworksServices(),
                suiteRouterHistory: mockSuiteRouterHistory(),
            },
            <TokenRowActions
                type="defi"
                token={token}
                tokenStatusType={TokenManagementAction.HIDE}
                account={account}
                network={getNetwork(ETH)}
                yieldOpportunities={[vault]}
                onDeactivateToken={jest.fn()}
            />,
        );
        await userEvent.click(screen.getByTestId(`@trading/tokens/yield-${flow}-button`));

        expect(
            screen.getByText(
                messages.TR_TURN_ON_SECURE_SYNC_FW_UPDATE_MODAL_HEADING.defaultMessage,
            ),
        ).toBeInTheDocument();
    });
});
