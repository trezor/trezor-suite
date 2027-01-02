import styled from 'styled-components';

import { injectDesktopApi } from '@suite/desktop-app-api';
import {
    selectDesktopUpdateAutomaticUpdateEnabled,
    selectDesktopUpdateEnabled,
} from '@suite/desktop-update';
import { Translation } from '@suite/intl';
import { SettingsAnchor } from '@suite/router';
import { Switch } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';

import { AnchoredSectionItem } from '#src/components/settings/AnchoredSectionItem';
import { useSelector } from '#src/hooks/suite/useSelector';

const PositionedSwitch = styled.div`
    align-self: center;
`;

export const AutomaticUpdate = () => {
    const { desktopApi } = useServices(injectDesktopApi);
    const isUpdateEnabled = useSelector(selectDesktopUpdateEnabled);
    const isAutomaticUpdateEnabled = useSelector(selectDesktopUpdateAutomaticUpdateEnabled);

    if (!isUpdateEnabled) {
        return null;
    }

    const handleChange = () => {
        const newValue = !isAutomaticUpdateEnabled;

        desktopApi.setAutomaticUpdateEnabled(newValue);
    };

    return (
        <AnchoredSectionItem
            anchorId={SettingsAnchor.AutomaticUpdate}
            title={<Translation id="TR_ALLOW_AUTOMATIC_SUITE_UPDATES" />}
            description={<Translation id="TR_ALLOW_AUTOMATIC_SUITE_UPDATES_DESCRIPTION" />}
            actions={
                <PositionedSwitch>
                    <Switch
                        data-testid="@isAutomaticUpdateEnabled-update/toggle-switch"
                        isChecked={isAutomaticUpdateEnabled}
                        onChange={handleChange}
                    />
                </PositionedSwitch>
            }
        />
    );
};
