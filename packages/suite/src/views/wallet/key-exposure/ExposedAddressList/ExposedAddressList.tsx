import { Translation } from '@suite/intl';
import { selectAccountByKey } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { Card, Column, Divider, Paragraph, Text } from '@trezor/components';

import { useSelector } from '#src/hooks/suite/useSelector';
import { selectExposedAddressSummariesByAccountKey } from '#src/selectors/wallet/keyExposureSelectors';

import { ExposedAddressRow } from './ExposedAddressRow';

type ExposedAddressListProps = {
    accountKey: AccountKey;
};

export const ExposedAddressList = ({ accountKey }: ExposedAddressListProps) => {
    const account = useSelector(state => selectAccountByKey(state, accountKey));
    const summaries = useSelector(state =>
        selectExposedAddressSummariesByAccountKey(state, accountKey),
    );

    if (!account) {
        return null;
    }

    if (summaries.length === 0) {
        return (
            <Card>
                <Paragraph typographyStyle="body-md">
                    <Translation id="TR_KEY_EXPOSURE_NOTHING_EXPOSED" />
                </Paragraph>
            </Card>
        );
    }

    return (
        <Card>
            <Column gap={16} alignItems="stretch">
                <Text typographyStyle="body-md">
                    <Translation id="TR_KEY_EXPOSURE_ADDRESS_LIST_TITLE" />
                </Text>
                <Divider margin={0} />
                <Column gap={16} alignItems="stretch">
                    {summaries.map(summary => (
                        <ExposedAddressRow
                            key={summary.address}
                            summary={summary}
                            symbol={account.symbol}
                        />
                    ))}
                </Column>
            </Column>
        </Card>
    );
};
