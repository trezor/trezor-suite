import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { selectShouldAnimateLoadingSkeleton } from '@suite/ui-animations';
import { Image, InfoItem, Row, Skeleton, Text } from '@trezor/components';

type ProviderInfoItemProps = {
    isLoading: boolean;
    name: string;
    logoUrl?: string;
};

export const ProviderInfoItem = ({ isLoading, name, logoUrl }: ProviderInfoItemProps) => {
    const shouldAnimateSkeleton = useSelector(selectShouldAnimateLoadingSkeleton);

    return (
        <InfoItem label={<Translation id="TR_BUY_PROVIDER" />} direction="row">
            {isLoading ? (
                <Skeleton width={100} height={20} animate={shouldAnimateSkeleton} />
            ) : (
                <Text typographyStyle="body-sm" as="div">
                    <Row gap={8} data-testid="@trading/form/info/provider">
                        {!!logoUrl && <Image imageSrc={logoUrl} maxHeight={24} borderRadius={4} />}
                        {name}
                    </Row>
                </Text>
            )}
        </InfoItem>
    );
};
