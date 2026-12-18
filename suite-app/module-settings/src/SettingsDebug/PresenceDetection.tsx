import { useSelector } from 'react-redux';

import { getPresenceDiagnosticsRows, selectPresenceDiagnostics } from '@suite/regions';
import { SectionItem } from '@trezor/product-components';

export const PresenceDetection = () => {
    const diagnostics = useSelector(selectPresenceDiagnostics);

    return getPresenceDiagnosticsRows(diagnostics).map(({ label, value }) => (
        <SectionItem key={label} title={label} description={value} />
    ));
};
