import { Translation } from '@suite/intl';
import { Column, Link, Text } from '@trezor/components';

import { FeesDisclaimer } from './FeesDisclaimer';

type FooterProps = {
    companyName?: string;
    termsUrl?: string;
};

export const Footer = ({ companyName, termsUrl }: FooterProps) => (
    <Column alignItems="center" margin={{ top: 48 }} gap={12}>
        <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
            {termsUrl ? (
                <Translation
                    id="TR_TRADING_TERMS"
                    values={{
                        provider: companyName,
                        comp: () => <Link href={termsUrl}>{companyName}</Link>,
                    }}
                />
            ) : (
                <Translation id="TR_TRADING_TERMS_NO_PROVIDER" />
            )}
        </Text>
        <FeesDisclaimer />
    </Column>
);
