import { useCallback } from 'react';
import { useSelector } from 'react-redux';

import { formatBridgeFeePercent } from '@suite-common/trading';
import { selectLocale, useTranslate } from '@suite-native/intl';

export const useFormatBridgeSpeedFee = () => {
    const locale = useSelector(selectLocale);
    const { translate } = useTranslate();

    return useCallback(
        (feePercent: number) => {
            if (feePercent > 0) {
                return formatBridgeFeePercent({ feePercent, locale });
            }

            return translate('moduleTrading.bridgeSpeed.feeFree');
        },
        [locale, translate],
    );
};
