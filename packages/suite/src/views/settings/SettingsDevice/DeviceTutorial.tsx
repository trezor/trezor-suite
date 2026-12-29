import { useState } from 'react';

import { Translation } from '@suite/intl';
import { SettingsAnchor } from '@suite/router';
import { showDeviceTutorialThunk } from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';
import { SectionItem } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';

import { AnchoredSectionItem } from '#src/components/settings/AnchoredSectionItem';

interface DeviceTutorialProps {
    isDeviceLocked: boolean;
}

export const DeviceTutorial = ({ isDeviceLocked }: DeviceTutorialProps) => {
    const { dispatch } = useServices(injectDispatch);
    const [isLoading, setIsLoading] = useState(false);

    const handleClick = async () => {
        setIsLoading(true);
        await dispatch(showDeviceTutorialThunk({ source: 'settings' }));
        setIsLoading(false);
    };

    return (
        <AnchoredSectionItem
            anchorId={SettingsAnchor.DeviceTutorial}
            title={<Translation id="TR_TREZOR_DEVICE_TUTORIAL_HEADING" />}
            description={<Translation id="TR_TREZOR_DEVICE_TUTORIAL_DESCRIPTION" />}
            actions={
                <SectionItem.Button
                    data-testid="@settings/device/tutorial-button"
                    onClick={handleClick}
                    isDisabled={isDeviceLocked || isLoading}
                    isLoading={isLoading}
                    tooltip={{
                        isActive: isDeviceLocked,
                        content: <Translation id="TR_CONNECT_UNLOCK_YOUR_DEVICE" />,
                    }}
                >
                    <Translation id="TR_START" />
                </SectionItem.Button>
            }
        />
    );
};
