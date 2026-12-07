import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { Anchor, SettingsAnchor } from '@suite/router';
import { selectIsSlip24Active, selectIsSlip24EnabledByMessageSystem } from '@suite-common/trading';
import { setSlip24SettingEnabled } from '@suite-common/wallet-core';
import { Switch, Tooltip } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { SectionItem } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';

export const Slip24 = () => {
    const { dispatch } = useServices(injectDispatch);
    const isSlip24EnabledByMessageSystem = useSelector(selectIsSlip24EnabledByMessageSystem);
    const isSlip24Active = useSelector(selectIsSlip24Active);

    const handleSwitchChange = (isChecked: boolean) => {
        dispatch(setSlip24SettingEnabled(isChecked));
    };

    return (
        <Anchor anchorId={SettingsAnchor.Slip24}>
            {({ anchorId, anchorRef, shouldHighlight }) => (
                <SectionItem
                    data-testid={anchorId}
                    ref={anchorRef}
                    shouldHighlight={shouldHighlight}
                    title={<Translation id="TR_SLIP24" />}
                    description={<Translation id="TR_SLIP24_DESCRIPTION" />}
                    actions={
                        <Tooltip
                            isActive={!isSlip24EnabledByMessageSystem}
                            content={<Translation id="TR_SLIP24_UNAVAILABLE" />}
                        >
                            <Switch
                                isChecked={isSlip24Active}
                                onChange={handleSwitchChange}
                                isDisabled={!isSlip24EnabledByMessageSystem}
                                data-testid="@settings/slip24-switch"
                            />
                        </Tooltip>
                    }
                />
            )}
        </Anchor>
    );
};
