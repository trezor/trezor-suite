import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import {
    type TradingAmountError,
    buyFormActions,
    selectBuyFormAmountError,
    selectBuyFormValidationContext,
} from '@suite-common/trading';

import {
    type FillBuyFormAmountLimitThunkDeps,
    type FillBuyFormAmountLimitThunkState,
    fillBuyFormAmountLimitThunk,
} from './buyFormThunks';

jest.mock('@suite-common/trading', () => ({
    ...jest.requireActual('@suite-common/trading'),
    selectBuyFormAmountError: jest.fn(),
    selectBuyFormValidationContext: jest.fn(),
}));

type ValidationContext = ReturnType<typeof selectBuyFormValidationContext>;

const VALIDATION_CONTEXT: ValidationContext = {
    amountInCrypto: false,
    amountLimits: {
        currency: 'btc',
        minFiat: '20.001',
        maxFiat: '1000.999',
        minCrypto: '0.000123456789',
        maxCrypto: '1.123456789',
    },
    fiatDecimals: 2,
    fiatCurrencyLabel: 'EUR',
    cryptoDecimals: 8,
    isAmountInSats: false,
};

const initStore = (report: jest.Mock) =>
    createTestCompositionRoot<FillBuyFormAmountLimitThunkDeps, FillBuyFormAmountLimitThunkState>({
        preloadedState: {},
        services: () => ({ analytics: mockDesktopAnalytics(report) }),
    }).services.store;

const mockAmountError = (type: TradingAmountError['type']) =>
    jest
        .mocked(selectBuyFormAmountError)
        .mockReturnValue({ type, key: 'TR_BUY_VALIDATION_ERROR_MINIMUM_FIAT' });

describe('fillBuyFormAmountLimitThunk', () => {
    beforeEach(() => {
        jest.mocked(selectBuyFormValidationContext).mockReturnValue(VALIDATION_CONTEXT);
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it.each([
        { type: 'minFiat', limit: 'min', amountType: 'fiat', amount: '20.01' },
        { type: 'maxFiat', limit: 'max', amountType: 'fiat', amount: '1000.99' },
        { type: 'minCrypto', limit: 'min', amountType: 'crypto', amount: '0.00012346' },
        { type: 'maxCrypto', limit: 'max', amountType: 'crypto', amount: '1.12345678' },
    ] as const)(
        'fills the $limit $amountType limit',
        async ({ type, limit, amountType, amount }) => {
            mockAmountError(type);
            const report = jest.fn();
            const store = initStore(report);

            await store.dispatch(fillBuyFormAmountLimitThunk());

            expect(store.getActions()).toContainEqual(
                buyFormActions.amountChanged({ amount, amountInput: amountType }),
            );
            expect(report).toHaveBeenCalledWith(
                expect.objectContaining({ payload: { type: 'buy', limit, amountType } }),
            );
        },
    );

    it('fills the crypto limit in sats when the amount is in sats', async () => {
        mockAmountError('minCrypto');
        jest.mocked(selectBuyFormValidationContext).mockReturnValue({
            ...VALIDATION_CONTEXT,
            isAmountInSats: true,
        });
        const store = initStore(jest.fn());

        await store.dispatch(fillBuyFormAmountLimitThunk());

        expect(store.getActions()).toContainEqual(
            buyFormActions.amountChanged({ amount: '12346', amountInput: 'crypto' }),
        );
    });

    it('ignores an amount error that is not a limit', async () => {
        mockAmountError('decimals');
        const report = jest.fn();
        const store = initStore(report);

        await store.dispatch(fillBuyFormAmountLimitThunk());

        expect(store.getActions()).not.toContainEqual(
            expect.objectContaining({ type: buyFormActions.amountChanged.type }),
        );
        expect(report).not.toHaveBeenCalled();
    });

    it('ignores a limit error without the amount limits', async () => {
        mockAmountError('minFiat');
        jest.mocked(selectBuyFormValidationContext).mockReturnValue({
            ...VALIDATION_CONTEXT,
            amountLimits: undefined,
        });
        const report = jest.fn();
        const store = initStore(report);

        await store.dispatch(fillBuyFormAmountLimitThunk());

        expect(store.getActions()).not.toContainEqual(
            expect.objectContaining({ type: buyFormActions.amountChanged.type }),
        );
        expect(report).not.toHaveBeenCalled();
    });
});
