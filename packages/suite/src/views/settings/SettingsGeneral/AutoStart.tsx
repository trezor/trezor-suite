import { useCallback, useEffect, useState } from 'react';

import styled from 'styled-components';

import { injectDesktopApi } from '@suite/desktop-app-api';
import { Translation } from '@suite/intl';
import { SettingsAnchor } from '@suite/router';
import { Switch } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';

import { AnchoredSectionItem } from '#src/components/settings/AnchoredSectionItem';

const PositionedSwitch = styled.div`
    align-self: center;
`;

export const AutoStart = () => {
    const { desktopApi } = useServices(injectDesktopApi);
    const [autoStartEnabled, setAutoStartEnabled] = useState(false);

    const updateAutoStartStatus = useCallback(() => {
        desktopApi.getAppAutoStartIsEnabled().then(result => {
            if (result.success) {
                setAutoStartEnabled(result.payload);
            }
        });
    }, [desktopApi]);
    // set initial state based on real electron settings
    useEffect(() => {
        updateAutoStartStatus();
    }, [updateAutoStartStatus]);

    const handleChange = (enabled: boolean) => {
        desktopApi.appAutoStart(enabled);
        Promise.resolve().then(() => updateAutoStartStatus());
    };

    return (
        <AnchoredSectionItem
            anchorId={SettingsAnchor.AutoStart}
            title={<Translation id="TR_AUTO_START" />}
            description={<Translation id="TR_AUTO_START_DESCRIPTION" />}
            actions={
                <PositionedSwitch>
                    <Switch
                        data-testid="@autostart/toggle-switch"
                        isChecked={!!autoStartEnabled}
                        onChange={() => handleChange(!autoStartEnabled)}
                    />
                </PositionedSwitch>
            }
        />
    );
};
