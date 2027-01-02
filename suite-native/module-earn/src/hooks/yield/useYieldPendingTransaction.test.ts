import { type YieldPendingTransactionState } from '@suite-common/wallet-core';
import { act, renderHookWithStoreProvider } from '@suite-native/test-utils-store';

import { useYieldPendingTransaction } from './useYieldPendingTransaction';

jest.mock('./useYieldPendingTransactionDetails', () => ({
    useYieldPendingTransactionDetails: () => ({ explorerUrl: null, openInBlockchain: jest.fn() }),
}));

const pendingTransaction: YieldPendingTransactionState = {
    type: 'deposit',
    txid: '0xpending',
    amount: '5',
};
const focused: Parameters<typeof useYieldPendingTransaction>[0] = {
    accountKey: null,
    isFocused: true,
    pendingTransaction,
    transactionType: 'deposit',
};

describe('useYieldPendingTransaction', () => {
    it('waits for the sheet that opened again after another screen covered it', async () => {
        const { result, rerender } = await renderHookWithStoreProvider(useYieldPendingTransaction, {
            initialProps: focused,
        });
        const dismissSheet = () => act(() => result.current.pendingModalProps?.onDismiss());

        await rerender({ ...focused, isFocused: false });
        await dismissSheet();
        expect(result.current.isSheetPresented).toBe(false);

        await rerender(focused);
        await rerender({ ...focused, pendingTransaction: null });
        expect(result.current.isSheetPresented).toBe(true);

        await dismissSheet();
        expect(result.current.isSheetPresented).toBe(false);
    });
});
