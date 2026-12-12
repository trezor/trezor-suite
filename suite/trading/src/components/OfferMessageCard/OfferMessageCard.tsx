import { Translation, type TranslationKey } from '@suite/intl';
import { Card, Paragraph } from '@trezor/components';

type OfferMessageCardProps = {
    message: TranslationKey;
    dataTestId: string;
};

export const OfferMessageCard = ({ message, dataTestId }: OfferMessageCardProps) => (
    <Card>
        <Paragraph
            typographyStyle="body-sm"
            intent="neutral"
            priority="secondary"
            align="center"
            margin={{ vertical: 8 }}
            data-testid={dataTestId}
        >
            <Translation id={message} />
        </Paragraph>
    </Card>
);
