import { Translation } from '@suite/intl';
import { Image, InfoItem, Row, Text } from '@trezor/components';

type ProviderInfoItemProps = {
    name: string;
    logoUrl?: string;
};

export const ProviderInfoItem = ({ name, logoUrl }: ProviderInfoItemProps) => (
    <InfoItem label={<Translation id="TR_BUY_PROVIDER" />} direction="row">
        <Text typographyStyle="body-sm" as="div">
            <Row gap={8} data-testid="@trading/form/info/provider">
                {!!logoUrl && <Image imageSrc={logoUrl} maxHeight={24} borderRadius={4} />}
                {name}
            </Row>
        </Text>
    </InfoItem>
);
