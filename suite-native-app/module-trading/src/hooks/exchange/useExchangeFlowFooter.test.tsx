import { type ReactNode } from 'react';

import { renderHookWithBasicProvider } from '@suite-native/test-utils';

import {
    ExchangeFlowFooterContext,
    type ExchangeFlowFooterState,
    hasExchangeFlowFooter,
    useExchangeFlowFooter,
} from './useExchangeFlowFooter';

const APPROVAL_FOOTER: ExchangeFlowFooterState = {
    type: 'approval',
    isReady: true,
    flowType: 'approve',
};

const FAILED_CONFIRMING_FOOTER: ExchangeFlowFooterState = {
    type: 'confirming',
    flowType: 'approve',
    isFailed: true,
    forceStatus: jest.fn(),
    approvalTxid: null,
    transactionStatus: { isConfirmed: false, isFailed: true, isPending: false },
};

describe('useExchangeFlowFooter', () => {
    const mockSetFooterState = jest.fn();

    const renderFooterHook = () =>
        renderHookWithBasicProvider(() => useExchangeFlowFooter(APPROVAL_FOOTER), {
            wrapper: ({ children }: { children: ReactNode }) => (
                <ExchangeFlowFooterContext value={mockSetFooterState}>
                    {children}
                </ExchangeFlowFooterContext>
            ),
        });

    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('publishes the footer of the step', async () => {
        await renderFooterHook();

        expect(mockSetFooterState).toHaveBeenLastCalledWith(APPROVAL_FOOTER);
    });

    it('clears the footer when the step unmounts', async () => {
        const { unmount } = await renderFooterHook();

        await unmount();

        expect(mockSetFooterState).toHaveBeenLastCalledWith(undefined);
    });

    it('throws outside of the exchange flow layout', async () => {
        jest.spyOn(console, 'error').mockImplementation(() => {});

        await expect(
            renderHookWithBasicProvider(() => useExchangeFlowFooter(APPROVAL_FOOTER)),
        ).rejects.toThrow('Exchange flow footer is used outside of the exchange flow layout');
    });
});

describe('hasExchangeFlowFooter', () => {
    it.each([
        [APPROVAL_FOOTER, true],
        [FAILED_CONFIRMING_FOOTER, false],
        [undefined, false],
    ] as const)('returns whether %j has a footer', (state, expected) => {
        expect(hasExchangeFlowFooter(state)).toBe(expected);
    });
});
