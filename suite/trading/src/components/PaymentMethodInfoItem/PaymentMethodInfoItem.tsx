import { type ReactNode } from 'react';

import { Translation, type TranslationKey } from '@suite/intl';
import { InfoItem, Text } from '@trezor/components';

type PaymentMethodInfoItemProps = {
    label: TranslationKey;
    children: ReactNode;
};

export const PaymentMethodInfoItem = ({ label, children }: PaymentMethodInfoItemProps) => (
    <InfoItem label={<Translation id={label} />} direction="row">
        <Text typographyStyle="body-sm" as="div">
            {children}
        </Text>
    </InfoItem>
);
