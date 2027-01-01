import { type ReactNode } from 'react';

import { AccountLabel } from '@suite/account';
import { type Account } from '@suite-common/wallet-types';
import { CardList, Column, Icon, Row } from '@trezor/components';
import { CaretRightIcon } from '@trezor/icons';
import { TokenIcon } from '@trezor/product-components';

type EarnSelectAccountItemProps = {
    account: Account;
    details?: ReactNode;
    value: ReactNode;
    onClick: () => void;
    'data-testid': string;
};

export const EarnSelectAccountItem = ({
    account,
    details,
    value,
    onClick,
    'data-testid': dataTestId,
}: EarnSelectAccountItemProps) => (
    <CardList.Item onClick={onClick} data-testid={dataTestId}>
        <Row flex="1" overflow="hidden">
            <TokenIcon networkSymbol={account.symbol} size={32} />

            <Column
                flex="1"
                overflow="hidden"
                gap={2}
                alignItems="flex-start"
                padding={{ left: 16 }}
            >
                <AccountLabel
                    account={account}
                    showAccountTypeBadge
                    accountTypeBadgeSize="small"
                    typographyStyle="body-md-strong"
                />

                {details}
            </Column>
        </Row>

        <Row gap={8} alignItems="center" flex="none">
            {value}

            <Icon as={CaretRightIcon} size={16} intent="neutral" priority="secondary" />
        </Row>
    </CardList.Item>
);
