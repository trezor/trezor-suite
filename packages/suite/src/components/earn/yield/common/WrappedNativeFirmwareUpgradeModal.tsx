import { FirmwareUpgradeNeededModal } from '@suite/firmware-upgrade';
import { useTranslation } from '@suite/intl';

import { type WrappedNativeFirmwareModal } from './useStartWrappedNativeFlow';

type WrappedNativeFirmwareUpgradeModalProps = {
    firmwareModal: WrappedNativeFirmwareModal;
};

export const WrappedNativeFirmwareUpgradeModal = ({
    firmwareModal: { isOpen, onClose, onUpdate },
}: WrappedNativeFirmwareUpgradeModalProps) => {
    const { translationString } = useTranslation();

    if (!isOpen) {
        return null;
    }

    return (
        <FirmwareUpgradeNeededModal
            onClose={onClose}
            onUpdate={onUpdate}
            featureName={translationString('TR_EARN_DEFI_YIELD')}
        />
    );
};
