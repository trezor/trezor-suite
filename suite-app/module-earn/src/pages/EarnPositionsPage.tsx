import { useTranslation } from '@suite/intl';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { EarnPositions, PageHeader, useLayout, useSelector } from '@trezor/suite';

export const EarnPositionsPage = () => {
    const { translationString } = useTranslation();
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const pageHeader = <PageHeader />;

    useLayout(translationString('TR_EARN_MY_POSITIONS'), pageHeader);

    return <EarnPositions deviceKey={selectedDeviceKey} />;
};
