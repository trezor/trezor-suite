import { renderHookWithBasicProvider } from '@suite-native/test-utils';

import { useSellTradeRequestOnMount } from './useSellTradeRequestOnMount';

describe('useSellTradeRequestOnMount', () => {
    it('requests the trade only on mount', async () => {
        const requestTradeWhenRequired = jest.fn();
        const { rerender } = await renderHookWithBasicProvider(
            () =>
                useSellTradeRequestOnMount({
                    requestTradeWhenRequired,
                }),
            { initialProps: {} },
        );

        await rerender({});

        expect(requestTradeWhenRequired).toHaveBeenCalledTimes(1);
    });
});
