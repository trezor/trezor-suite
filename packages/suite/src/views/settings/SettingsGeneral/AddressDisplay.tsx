import { events, injectDesktopAnalytics } from '@suite/analytics';
import { Translation } from '@suite/intl';
import { SettingsAnchor } from '@suite/router';
import { selectAddressDisplayType, setAddressDisplayType } from '@suite-common/wallet-core';
import { AddressDisplayOptions } from '@suite-common/wallet-types';
import { Switch } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { AnchoredSectionItem } from '#src/components/settings/AnchoredSectionItem';
import { useSelector } from '#src/hooks/suite/useSelector';

const getAddressDisplayType = (value: boolean) =>
    value ? AddressDisplayOptions.CHUNKED : AddressDisplayOptions.ORIGINAL;

export const AddressDisplay = () => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);

    const selectedAddressDisplay = useSelector(selectAddressDisplayType);

    const onChange = (value: boolean) => {
        const addressDisplayType = getAddressDisplayType(value);

        analytics.report({
            type: events.settingsGeneralAddressDisplayTypeEvent.name,
            payload: { addressDisplayType },
        });

        dispatch(setAddressDisplayType(addressDisplayType));
    };

    return (
        <AnchoredSectionItem
            anchorId={SettingsAnchor.AddressDisplay}
            title={<Translation id="TR_ADDRESS_DISPLAY" />}
            description={<Translation id="TR_ADDRESS_DISPLAY_DESCRIPTION" />}
            actions={
                <Switch
                    isChecked={selectedAddressDisplay === AddressDisplayOptions.CHUNKED}
                    onChange={onChange}
                />
            }
        />
    );
};
