import { Translation, type TranslationId } from '@suite/intl';
import { Icon, Row, Text } from '@trezor/components';
import { type IconComponent } from '@trezor/components';

type StakingPositionDetailPromoFeatureProps = {
    icon: IconComponent;
    translationId: TranslationId;
};

export const StakingPositionDetailPromoFeature = ({
    icon,
    translationId,
}: StakingPositionDetailPromoFeatureProps) => (
    <Row alignItems="center" gap={12}>
        <Icon as={icon} size={20} intent="brand" />

        <Text typographyStyle="body-sm">
            <Translation id={translationId} />
        </Text>
    </Row>
);
