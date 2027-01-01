import { Address } from '@suite/address';
import { Icon, Link, Row } from '@trezor/components';
import { CaretRightIcon } from '@trezor/icons';

type DetailTxIdProps = {
    value: string;
    href?: string;
    onClick?: () => void;
};

export const DetailTxId = ({ value, href, onClick }: DetailTxIdProps) => {
    const isLink = !!href || !!onClick;
    const address = (
        <Address
            isTruncated
            isChunked={false}
            isCopyAllowed
            value={value}
            intent={isLink ? 'brand' : undefined}
            data-testid="@trading/transaction/detail/txid"
        />
    );

    if (!isLink) {
        return address;
    }

    return (
        <Link href={href} onClick={onClick}>
            <Row gap={4}>
                {address}
                <Icon as={CaretRightIcon} size={16} intent="brand" />
            </Row>
        </Link>
    );
};
