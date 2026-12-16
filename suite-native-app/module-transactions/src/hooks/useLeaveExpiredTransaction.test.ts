import { type BlockchainRootState, blockchainInitialState } from '@suite-common/wallet-core';
import {
    createStoreFromPreloadedState,
    renderHookWithStoreProvider,
} from '@suite-native/test-utils-store';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { useLeaveExpiredTransaction } from './useLeaveExpiredTransaction';

const mockNavigation = { canGoBack: jest.fn(), goBack: jest.fn() };
let mockIsFocused = true;
jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useNavigation: () => mockNavigation,
    useIsFocused: () => mockIsFocused,
}));

type HookProps = Parameters<typeof useLeaveExpiredTransaction>[0];

const symbol = asNetworkSymbol('sol');
const DEADLINE = 1_350;
const placeholder: HookProps = { transaction: { symbol, deadline: DEADLINE } };
const backendTransaction: HookProps = { transaction: { symbol, deadline: undefined } };
const missing: HookProps = { transaction: null };

const renderLeaveExpiredTransaction = (initialProps: HookProps, blockHeight = DEADLINE + 1) =>
    renderHookWithStoreProvider(useLeaveExpiredTransaction, {
        initialProps,
        services: {
            store: createStoreFromPreloadedState<BlockchainRootState>({
                wallet: {
                    blockchain: {
                        ...blockchainInitialState,
                        [symbol]: { ...blockchainInitialState[symbol], blockHeight },
                    },
                },
            }),
        },
    });

describe('useLeaveExpiredTransaction', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockIsFocused = true;
        mockNavigation.canGoBack.mockReturnValue(true);
    });

    it('goes back once the pending entry it showed expired', async () => {
        const { result, rerender } = await renderLeaveExpiredTransaction(placeholder);

        expect(result.current).toBe(false);
        expect(mockNavigation.goBack).not.toHaveBeenCalled();

        await rerender(missing);

        expect(result.current).toBe(true);
        expect(mockNavigation.goBack).toHaveBeenCalledTimes(1);
    });

    it('waits for the focus before it goes back', async () => {
        const { rerender } = await renderLeaveExpiredTransaction(placeholder);

        mockIsFocused = false;
        await rerender(missing);
        expect(mockNavigation.goBack).not.toHaveBeenCalled();

        mockIsFocused = true;
        await rerender(missing);
        expect(mockNavigation.goBack).toHaveBeenCalledTimes(1);
    });

    it('stays while a transaction the backend reported is missing for a moment', async () => {
        const { result, rerender } = await renderLeaveExpiredTransaction(placeholder);

        await rerender(backendTransaction);
        await rerender(missing);

        expect(result.current).toBe(false);
        expect(mockNavigation.goBack).not.toHaveBeenCalled();
    });

    it('leaves the way back to the cancellation that replaced the pending entry', async () => {
        const { result, rerender } = await renderLeaveExpiredTransaction(placeholder, DEADLINE);

        await rerender(missing);

        expect(result.current).toBe(false);
        expect(mockNavigation.goBack).not.toHaveBeenCalled();
    });

    it('stays while the transaction has not shown yet', async () => {
        const { result } = await renderLeaveExpiredTransaction(missing);

        expect(result.current).toBe(false);
        expect(mockNavigation.goBack).not.toHaveBeenCalled();
    });
});
