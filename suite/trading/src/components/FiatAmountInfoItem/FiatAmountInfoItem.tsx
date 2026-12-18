import { Translation, type TranslationKey } from '@suite/intl';
import { InfoItem, Text } from '@trezor/components';

import { FiatAmount } from '../FiatAmount/FiatAmount';

type FiatAmountInfoItemProps = {
    label: TranslationKey;
    amount?: string;
    fiatCurrency?: string;
};

export const FiatAmountInfoItem = ({ label, amount, fiatCurrency }: FiatAmountInfoItemProps) => (
    <InfoItem label={<Translation id={label} />} direction="row">
        <Text typographyStyle="body-sm" as="div" data-testid="@trading/form/info/fiat-amount">
            <FiatAmount amount={amount} fiatCurrency={fiatCurrency} />
        </Text>
    </InfoItem>
);
