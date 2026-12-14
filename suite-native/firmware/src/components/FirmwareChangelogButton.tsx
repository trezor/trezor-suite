import { type DeviceKey } from '@suite-common/suite-types';
import { TextButton, useBottomSheetModal } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';

import { FirmwareChangelog } from './FirmwareChangelog';

type FirmwareChangelogButtonProps = {
    deviceKey: DeviceKey | undefined;
};

export const FirmwareChangelogButton = ({ deviceKey }: FirmwareChangelogButtonProps) => {
    const { bottomSheetRef, openModal, closeModal } = useBottomSheetModal();

    return (
        <>
            <TextButton
                iconLeft="question"
                intent="neutral"
                priority="secondary"
                size="small"
                isUnderlined
                onPress={openModal}
            >
                <Translation id="firmware.changelog.button" />
            </TextButton>
            <FirmwareChangelog deviceKey={deviceKey} ref={bottomSheetRef} onClose={closeModal} />
        </>
    );
};
