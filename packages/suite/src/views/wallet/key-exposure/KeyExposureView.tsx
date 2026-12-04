import { Translation } from '@suite/intl';
import { type AccountKey } from '@suite-common/wallet-types';
import { Banner, Column } from '@trezor/components';

import { useSelector } from '#src/hooks/suite/useSelector';
import { selectKeyExposureSummaryByAccountKey } from '#src/selectors/wallet/keyExposureSelectors';

import { ExposedAddressList } from './ExposedAddressList/ExposedAddressList';
import { KeyExposureSummaryCard } from './KeyExposureSummaryCard';

type KeyExposureViewProps = {
    accountKey: AccountKey;
};

export const KeyExposureView = ({ accountKey }: KeyExposureViewProps) => {
    const summary = useSelector(state => selectKeyExposureSummaryByAccountKey(state, accountKey));

    if (!summary) {
        return null;
    }

    if (!summary.isAnalysisAvailable) {
        return (
            <Banner
                icon
                intent="info"
                description={<Translation id="TR_KEY_EXPOSURE_UNAVAILABLE" />}
            />
        );
    }

    return (
        <Column gap={24} alignItems="stretch">
            <KeyExposureSummaryCard accountKey={accountKey} />
            <ExposedAddressList accountKey={accountKey} />
        </Column>
    );
};
