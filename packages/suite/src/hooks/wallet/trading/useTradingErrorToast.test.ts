import { createTestCompositionRoot, renderHookWithStoreProvider } from '@suite-common/test-utils';
import { notificationsActions } from '@suite-common/toast-notifications';
import { type TradingError } from '@suite-common/trading';

import { useTradingErrorToast } from './useTradingErrorToast';
import { type MockSuiteState } from '../../../../mocks/mockInitialAppState';

jest.mock('@suite/intl', () => ({
    ...jest.requireActual('@suite/intl'),
    useTranslation: () => ({ translationString: (id: string) => id }),
}));

const showTradingErrorToast = (tradingError: TradingError) => {
    const { services } = createTestCompositionRoot<void, MockSuiteState>({ preloadedState: {} });
    const { result } = renderHookWithStoreProvider(() => useTradingErrorToast(), { services });

    result.current.showTradingErrorToast(tradingError);

    return services.store
        .getActions()
        .filter(notificationsActions.addToast.match)
        .map(action => action.payload);
};

describe(useTradingErrorToast.name, () => {
    it('shows the translated trading error', () => {
        expect(
            showTradingErrorToast({ type: 'sign-tx-error', code: 'sign-transaction-failed' }),
        ).toEqual([
            expect.objectContaining({
                type: 'sign-tx-error',
                error: 'TR_TRADING_SIGN_TRANSACTION_FAILED',
            }),
        ]);
    });

    it('shows nothing for a failed broadcast', () => {
        expect(
            showTradingErrorToast({ type: 'sign-tx-error', code: 'push-transaction-failed' }),
        ).toEqual([]);
    });
});
