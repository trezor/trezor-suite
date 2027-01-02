import { useDevice } from '@suite/device';
import { Translation } from '@suite/intl';
import { metadataLabelingActions } from '@suite/metadata';
import { SettingsAnchor } from '@suite/router';
import { useServices } from '@trezor/dependency-injection';
import { SectionItem } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';

import { AnchoredSectionItem } from '#src/components/settings/AnchoredSectionItem';

export const ConnectLabelingProvider = () => {
    const { dispatch } = useServices(injectDispatch);
    const { device } = useDevice();
    const isDeviceConnected = device?.connected && device?.available;
    const handleClick = () => dispatch(metadataLabelingActions.initThunk(true));

    return (
        <AnchoredSectionItem
            anchorId={SettingsAnchor.LabelingConnect}
            title={<Translation id="TR_LABELING_NOT_SYNCED" />}
            description={<Translation id="TR_TO_MAKE_YOUR_LABELS_PERSISTENT" />}
            actions={
                <SectionItem.Button
                    intent="brand"
                    onClick={handleClick}
                    isDisabled={!isDeviceConnected}
                    data-testid="@settings/metadata/connect-provider-button"
                    tooltip={{
                        isActive: !isDeviceConnected,
                        content: <Translation id="TR_DEVICE_NOT_CONNECTED" />,
                    }}
                >
                    <Translation id="TR_CONNECT" />
                </SectionItem.Button>
            }
        />
    );
};
