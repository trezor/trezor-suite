import '@suite-common/test-utils/globalOverrides';

import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { initialMetadataState } from '@suite/metadata';
import { createTestCompositionRoot, testMocks } from '@suite-common/test-utils';
import { notificationsActions } from '@suite-common/toast-notifications';
import { transactionsInitialState } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { mock } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { type WithServices } from '@trezor/redux-utils';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { ExportAction } from './ExportAction';
import {
    type MockSuiteState,
    mockInitialAppState,
} from '../../../../../../mocks/mockInitialAppState';

type SaveAs = (data: Blob, fileName: string) => void;

const account = mockWalletAccount({ symbol: asNetworkSymbol('btc') });
const coinjoinAccount: Account = {
    ...account,
    accountType: 'coinjoin',
    backendType: 'coinjoin',
    status: 'ready',
};

const exportAccount = async (exportedAccount: Account, saveAs = mock<SaveAs>()) => {
    const { services } = createTestCompositionRoot<
        WithServices<{ saveAs: SaveAs }>,
        MockSuiteState
    >({
        preloadedState: {
            ...mockInitialAppState,
            metadata: initialMetadataState,
            wallet: {
                ...mockInitialAppState.wallet,
                accounts: [exportedAccount],
                transactions: {
                    ...transactionsInitialState,
                    transactions: {
                        [exportedAccount.key]: [testMocks.getWalletTransaction()],
                    },
                },
            },
        },
        services: () => ({ saveAs }),
    });
    renderWithProviders(
        { ...services, analytics: mockDesktopAnalytics() },
        <ExportAction account={exportedAccount} searchQuery="" />,
    );

    await userEvent.click(screen.getByTestId('@wallet/accounts/export-transactions/dropdown'));
    await userEvent.click(screen.getByTestId('@wallet/accounts/export-transactions/json'));

    return { saveAs, store: services.store };
};

const errorToast = expect.objectContaining({
    type: notificationsActions.addToast.type,
    payload: expect.objectContaining({ type: 'error' }),
});

// Every load of the history fails here, because the mocked backend rejects `getAccountInfo`.
describe(ExportAction.name, () => {
    beforeEach(() => {
        jest.spyOn(console, 'error').mockImplementation();
    });

    it('shows an error and saves no file when the history fails to load', async () => {
        const { saveAs, store } = await exportAccount(account);

        await waitFor(() => expect(store.getActions()).toContainEqual(errorToast));
        expect(saveAs).not.toHaveBeenCalled();
    });

    it('exports a coinjoin account, whose history is already stored', async () => {
        const { saveAs, store } = await exportAccount(coinjoinAccount);

        await waitFor(() => expect(saveAs).toHaveBeenCalledTimes(1));
        expect(store.getActions()).not.toContainEqual(errorToast);
    });

    it('shows an error when the file cannot be created', async () => {
        const saveAs = mock<SaveAs>(() => {
            throw new Error('Cannot save');
        });
        const { store } = await exportAccount(coinjoinAccount, saveAs);

        await waitFor(() => expect(store.getActions()).toContainEqual(errorToast));
    });
});
