import { getTradingFormOfferAction } from './getTradingFormOfferAction';

describe('getTradingFormOfferAction', () => {
    it.each([false, true])(
        'offers to continue when the network fee is known (last compose failed: %s)',
        hasComposeFailed => {
            const action = getTradingFormOfferAction({
                isReadyExceptNetworkFee: true,
                isNetworkFeeMissing: false,
                hasComposeFailed,
            });

            expect(action).toBe('confirm');
        },
    );

    it('reports a failed fee estimate when the network fee is missing and could not be composed', () => {
        const action = getTradingFormOfferAction({
            isReadyExceptNetworkFee: true,
            isNetworkFeeMissing: true,
            hasComposeFailed: true,
        });

        expect(action).toBe('fee-estimate-error');
    });

    it('offers nothing while the network fee is not composed yet', () => {
        const action = getTradingFormOfferAction({
            isReadyExceptNetworkFee: true,
            isNetworkFeeMissing: true,
            hasComposeFailed: false,
        });

        expect(action).toBe('none');
    });

    it.each([
        { isNetworkFeeMissing: false, hasComposeFailed: false },
        { isNetworkFeeMissing: true, hasComposeFailed: true },
    ])(
        'offers nothing while the rest of the form is not ready (%o)',
        ({ isNetworkFeeMissing, hasComposeFailed }) => {
            const action = getTradingFormOfferAction({
                isReadyExceptNetworkFee: false,
                isNetworkFeeMissing,
                hasComposeFailed,
            });

            expect(action).toBe('none');
        },
    );
});
