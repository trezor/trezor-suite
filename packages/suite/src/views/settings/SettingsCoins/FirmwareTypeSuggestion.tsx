import { useDevice } from '@suite/device';
import { setFlag } from '@suite/flags';
import { Translation } from '@suite/intl';
import { SettingsAnchor, gotoThunk } from '@suite/router';
import { type DeviceKey } from '@suite-common/suite-types';
import { Banner, Paragraph } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { hasBitcoinOnlyFirmware } from '@trezor/device-utils';
import { CurrencyBtcIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

type FirmwareTypeSuggestionProps = {
    deviceKey: DeviceKey | undefined;
};

export const FirmwareTypeSuggestion = ({ deviceKey }: FirmwareTypeSuggestionProps) => {
    const { dispatch } = useServices(injectDispatch);
    const { device } = useDevice(deviceKey);

    const translationId = hasBitcoinOnlyFirmware(device)
        ? 'TR_SETTINGS_COINS_REGULAR_FIRMWARE_SUGGESTION'
        : 'TR_SETTINGS_COINS_BITCOIN_ONLY_FIRMWARE_SUGGESTION';

    const handleClose = () => dispatch(setFlag({ key: 'firmwareTypeBannerClosed', value: true }));

    const goToFirmwareType = () =>
        dispatch(gotoThunk({ routeName: 'settings-device', anchor: SettingsAnchor.FirmwareType }));

    return (
        <Banner
            intent="info"
            icon={CurrencyBtcIcon}
            rightContent={
                <Banner.Button onClick={handleClose}>
                    <Translation id="TR_GOT_IT" />
                </Banner.Button>
            }
            description={
                <Paragraph>
                    <Translation
                        id={translationId}
                        values={{
                            button: chunks => (
                                <Banner.Button
                                    margin={{ horizontal: 2 }}
                                    intent="info"
                                    size="small"
                                    onClick={goToFirmwareType}
                                >
                                    {chunks}
                                </Banner.Button>
                            ),
                            bitcoinOnly: <Translation id="TR_FIRMWARE_TYPE_BITCOIN_ONLY" />,
                            regular: <Translation id="TR_FIRMWARE_TYPE_REGULAR" />,
                        }}
                    />
                </Paragraph>
            }
        />
    );
};
