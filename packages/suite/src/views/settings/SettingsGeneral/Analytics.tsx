import styled from 'styled-components';

import { injectDesktopAnalytics } from '@suite/analytics';
import { Translation } from '@suite/intl';
import { SettingsAnchor } from '@suite/router';
import { selectIsAnalyticsEnabled } from '@suite-common/analytics-redux';
import { Switch } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';

import { AnchoredSectionItem } from '#src/components/settings/AnchoredSectionItem';
import { useSelector } from '#src/hooks/suite/useSelector';

const PositionedSwitch = styled.div`
    align-self: center;
`;

export const Analytics = () => {
    const isAnalyticsEnabled = useSelector(selectIsAnalyticsEnabled);
    const { analytics } = useServices(injectDesktopAnalytics);

    return (
        <AnchoredSectionItem
            anchorId={SettingsAnchor.Analytics}
            title={<Translation id="TR_ALLOW_ANALYTICS" />}
            description={<Translation id="TR_ALLOW_ANALYTICS_DESCRIPTION" />}
            actions={
                <PositionedSwitch>
                    <Switch
                        data-testid="@analytics/toggle-switch"
                        isChecked={isAnalyticsEnabled}
                        onChange={() => {
                            if (isAnalyticsEnabled) {
                                analytics.disable();
                            } else {
                                analytics.enable();
                            }
                        }}
                    />
                </PositionedSwitch>
            }
        />
    );
};
