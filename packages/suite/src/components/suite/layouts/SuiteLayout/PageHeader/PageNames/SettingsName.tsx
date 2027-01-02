import { useSelector } from 'react-redux';

import { useDebugModeActivator } from '@suite/debug';
import { Translation } from '@suite/intl';
import { gotoThunk, selectIsOnboardingSettings } from '@suite/router';
import { Row } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { BasicName } from './BasicName';
import { PageHeaderBackButton } from './PageHeaderBackButton';

export const SettingsName = () => {
    const handleTitleClick = useDebugModeActivator();
    const { dispatch } = useServices(injectDispatch);
    const isOnboardingSettings = useSelector(selectIsOnboardingSettings);

    return (
        <Row alignItems="center" gap={16}>
            {isOnboardingSettings && (
                <PageHeaderBackButton
                    onClick={() => dispatch(gotoThunk({ routeName: 'onboarding-index' }))}
                    data-testid="@settings/back"
                />
            )}
            <BasicName onClick={handleTitleClick} data-testid="@settings/menu/title">
                <Translation id="TR_SETTINGS" />
            </BasicName>
        </Row>
    );
};
