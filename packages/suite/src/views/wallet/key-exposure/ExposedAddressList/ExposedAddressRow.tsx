import { Address } from '@suite/address';
import { Translation } from '@suite/intl';
import { type ExposedAddressSummary } from '@suite-common/key-exposure';
import { type NetworkSymbol } from '@suite-common/wallet-config';
import { formatNetworkAmount } from '@suite-common/wallet-utils';
import { Column, Row, Text } from '@trezor/components';

import { FormattedCryptoAmount } from '#src/components/suite/FormattedCryptoAmount';
import { UtxoKeyExposure } from '#src/components/wallet/UtxoKeyExposure';

type ExposedAddressRowProps = {
    summary: ExposedAddressSummary;
    symbol: NetworkSymbol;
};

export const ExposedAddressRow = ({ summary, symbol }: ExposedAddressRowProps) => (
    <Row gap={24} justifyContent="space-between" alignItems="flex-start">
        <Column gap={4} minWidth={0}>
            <Address value={summary.address} isTruncated isCopyAllowed />
            <Row gap={12}>
                <UtxoKeyExposure exposure={summary.exposure} />
                <Text typographyStyle="body-xs" intent="neutral" priority="secondary">
                    <Translation
                        id="TR_KEY_EXPOSURE_COIN_COUNT"
                        values={{ count: summary.utxoCount }}
                    />
                </Text>
            </Row>
        </Column>
        <Text textWrap="nowrap">
            <FormattedCryptoAmount
                value={formatNetworkAmount(summary.amount, symbol)}
                networkSymbol={symbol}
            />
        </Text>
    </Row>
);
