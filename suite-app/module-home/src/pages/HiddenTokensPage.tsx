import { useMemo } from 'react';

import { useTranslation } from '@suite/intl';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { HiddenTokensList, PageHeader, useLayout, useSelector } from '@trezor/suite';

export const HiddenTokensPage = () => {
    const { translationString } = useTranslation();
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const pageHeader = useMemo(() => <PageHeader />, []);

    useLayout(translationString('TR_HIDDEN_TOKENS'), pageHeader);

    return <HiddenTokensList deviceKey={selectedDeviceKey} />;
};
