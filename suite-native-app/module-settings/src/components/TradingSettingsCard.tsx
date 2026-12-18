import { useSelector } from 'react-redux';

import { selectDeviceHasTradingTrades } from '@suite-common/trading';
import { Translation, type TxKeyPath } from '@suite-native/intl';
import {
    selectIsTradingCountrySet,
    selectIsTradingResidenceSelectionAvailable,
} from '@suite-native/trading-shared';

import { AppSettingsCardWithIconLayout } from './AppSettingsCardWithIconLayout';

export type TradingSettingsCardProps = {
    onPress: () => void;
    testID?: string;
};

const getSubtitleId = (
    isResidenceSelectionAvailable: boolean,
    hasTradingTrades: boolean,
): TxKeyPath => {
    if (!isResidenceSelectionAvailable) {
        return 'moduleSettings.items.general.trading.subtitleExport';
    }

    if (hasTradingTrades) {
        return 'moduleSettings.items.general.trading.subtitleResidenceAndExport';
    }

    return 'moduleSettings.items.general.trading.subtitle';
};

export const TradingSettingsCard = (props: TradingSettingsCardProps) => {
    const isResidenceSelectionAvailable = useSelector(selectIsTradingResidenceSelectionAvailable);
    const isTradingCountrySet = useSelector(selectIsTradingCountrySet);
    const hasTradingTrades = useSelector(selectDeviceHasTradingTrades);

    if (!isResidenceSelectionAvailable && !hasTradingTrades) {
        return null;
    }

    if (isResidenceSelectionAvailable && !isTradingCountrySet) {
        return (
            <AppSettingsCardWithIconLayout
                title={<Translation id="moduleSettings.items.general.trading.titleInactive" />}
                subtitle={
                    <Translation id="moduleSettings.items.general.trading.subtitleInactive" />
                }
                icon="arrowsLeftRight"
                variant="primary"
                {...props}
            />
        );
    }

    return (
        <AppSettingsCardWithIconLayout
            title={<Translation id="moduleSettings.items.general.trading.title" />}
            subtitle={
                <Translation id={getSubtitleId(isResidenceSelectionAvailable, hasTradingTrades)} />
            }
            icon="arrowsLeftRight"
            variant="normal"
            {...props}
        />
    );
};
