import { getWrappedNativeMaxInteractionElement } from './wrappedNativeAnalyticsUtils';

describe('getWrappedNativeMaxInteractionElement', () => {
    it('returns wrap-max for the wrap flow', () => {
        expect(getWrappedNativeMaxInteractionElement('wrap')).toBe('wrap-max');
    });

    it('returns unwrap-max for the unwrap flow', () => {
        expect(getWrappedNativeMaxInteractionElement('unwrap')).toBe('unwrap-max');
    });
});
