import { type ReactNode } from 'react';
import { FormattedDate } from 'react-intl';

import { Translation } from '@suite/intl';
import { AddressFormatter } from '@suite-common/formatters';
import { Button, Column, InfoItem, Row, Text } from '@trezor/components';
import { CopyIcon } from '@trezor/icons';

type DetailTradeInfoProps = {
    orderId?: string;
    onCopyOrderId: () => void;
    date: string;
    children?: ReactNode;
};

export const DetailTradeInfo = ({
    orderId,
    onCopyOrderId,
    date,
    children,
}: DetailTradeInfoProps) => (
    <Text typographyStyle="body-sm" as="div">
        <Column gap={12}>
            {!!orderId && (
                <InfoItem label={<Translation id="TR_TRADE_ID" />} direction="row">
                    <Row gap={12}>
                        <Text data-testid="@trading/transaction/detail/order-id">
                            {AddressFormatter.format(orderId, {
                                format: 'long',
                                isChunked: false,
                            })}
                        </Text>
                        <Button
                            size="small"
                            intent="neutral"
                            priority="secondary"
                            iconLeft={CopyIcon}
                            onClick={onCopyOrderId}
                        >
                            <Translation id="TR_COPY_TO_CLIPBOARD" />
                        </Button>
                    </Row>
                </InfoItem>
            )}
            {children}
            <InfoItem label={<Translation id="TR_TRADING_DETAIL_PLACED" />} direction="row">
                <FormattedDate
                    value={date}
                    year="numeric"
                    month="long"
                    day="numeric"
                    hour="numeric"
                    minute="numeric"
                    hourCycle="h23"
                />
            </InfoItem>
        </Column>
    </Text>
);
