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
    amountLimits: undefined,
    fiatDecimals: 2,
    cryptoDecimals: 8,
    isAmountInSats: false,
};

const initStore = (report: jest.Mock) =>
    createTestCompositionRoot<FillBuyFormAmountLimitThunkDeps, FillBuyFormAmountLimitThunkState>({
        preloadedState: {},
        services: () => ({ analytics: mockDesktopAnalytics(report) }),
    }).services.store;

const mockAmountError = (error: TradingAmountError) =>
    jest.mocked(selectBuyFormAmountError).mockReturnValue(error);

const mockAmountInSats = () =>
    jest
        .mocked(selectBuyFormValidationContext)
        .mockReturnValue({ ...VALIDATION_CONTEXT, isAmountInSats: true });

describe('fillBuyFormAmountLimitThunk', () => {
    beforeEach(() => {
        jest.mocked(selectBuyFormValidationContext).mockReturnValue(VALIDATION_CONTEXT);
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it.each([
        { type: 'minFiat', limit: 'min', amountType: 'fiat', amount: '20.01' },
        { type: 'maxCrypto', limit: 'max', amountType: 'crypto', amount: '1.12345678' },
    ] as const)(
        'fills the $limit $amountType limit of the error',
        async ({ type, limit, amountType, amount }) => {
            mockAmountError({ type, amount });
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
        mockAmountError({ type: 'minCrypto', amount: '0.00012346' });
        mockAmountInSats();
        const store = initStore(jest.fn());

        await store.dispatch(fillBuyFormAmountLimitThunk());

        expect(store.getActions()).toContainEqual(
            buyFormActions.amountChanged({ amount: '12346', amountInput: 'crypto' }),
        );
    });

    it('keeps the fiat limit as it is when the crypto amount is in sats', async () => {
        mockAmountError({ type: 'minFiat', amount: '20.01' });
        mockAmountInSats();
        const store = initStore(jest.fn());

        await store.dispatch(fillBuyFormAmountLimitThunk());

        expect(store.getActions()).toContainEqual(
            buyFormActions.amountChanged({ amount: '20.01', amountInput: 'fiat' }),
        );
    });

    it('ignores an amount error that is not a limit', async () => {
        mockAmountError({ type: 'decimals', decimals: 2 });
        const report = jest.fn();
        const store = initStore(report);

        await store.dispatch(fillBuyFormAmountLimitThunk());

        expect(store.getActions()).not.toContainEqual(
            expect.objectContaining({ type: buyFormActions.amountChanged.type }),
        );
        expect(report).not.toHaveBeenCalled();
    });
});
