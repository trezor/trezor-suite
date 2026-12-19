import { Translation } from '@suite/intl';
import { Image, Row, TextButton, type TextButtonProps } from '@trezor/components';
import { ArrowSquareOutIcon } from '@trezor/icons';

type DetailStatusLinkProps = Pick<TextButtonProps, 'priority'> & {
    url: string;
    providerName: string;
    logoUrl?: string;
};

export const DetailStatusLink = ({
    url,
    providerName,
    logoUrl,
    priority,
}: DetailStatusLinkProps) => (
    <Row gap={8}>
        {!!logoUrl && <Image imageSrc={logoUrl} maxHeight={24} borderRadius={4} />}
        <TextButton
            size="small"
            intent="neutral"
            priority={priority}
            isUnderlined
            iconRight={ArrowSquareOutIcon}
            href={url}
            target="_blank"
            data-testid="@trading/transaction/detail/status-link"
        >
            <Translation id="TR_TRADING_DETAIL_CHECK_STATUS" values={{ providerName }} />
        </TextButton>
    </Row>
);
