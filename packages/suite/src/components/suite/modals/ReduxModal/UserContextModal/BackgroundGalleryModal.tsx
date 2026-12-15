import { Translation } from '@suite/intl';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { Card, Modal } from '@trezor/components';

import { HomescreenGallery } from '#src/components/suite/HomescreenGallery';
import { useSelector } from '#src/hooks/suite/useSelector';

type BackgroundGalleryModalProps = {
    onCancel: () => void;
};

export const BackgroundGalleryModal = ({ onCancel }: BackgroundGalleryModalProps) => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);

    return (
        <Modal heading={<Translation id="TR_HOMESCREEN_GALLERY" />} onCancel={onCancel} width={600}>
            <Card>
                <HomescreenGallery deviceKey={selectedDeviceKey} />
            </Card>
        </Modal>
    );
};
