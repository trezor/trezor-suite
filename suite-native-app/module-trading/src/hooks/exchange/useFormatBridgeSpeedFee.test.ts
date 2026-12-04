import { getTranslation } from '@suite-native/intl';

import { useFormatBridgeSpeedFee } from './useFormatBridgeSpeedFee';
import { renderHookWithTradingProvider } from '../../test-utils/tradingTestUtils';

describe('useFormatBridgeSpeedFee', () => {
    it('should format a positive fee as a percentage', async () => {
        const { result } = await renderHookWithTradingProvider(() => useFormatBridgeSpeedFee());

        expect(result.current(0.01)).toBe('0.01%');
    });

    it('should return the free label for a zero fee', async () => {
        const { result } = await renderHookWithTradingProvider(() => useFormatBridgeSpeedFee());

        expect(result.current(0)).toBe(getTranslation('moduleTrading.bridgeSpeed.feeFree'));
    });
});
