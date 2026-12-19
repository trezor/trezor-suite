import { type ReactNode } from 'react';

import { Column, H3, Paragraph } from '@trezor/components';

type DetailTerminalStateProps = {
    artwork?: ReactNode;
    title: ReactNode;
    description: ReactNode;
    action?: ReactNode;
    children?: ReactNode;
};

export const DetailTerminalState = ({
    artwork,
    title,
    description,
    action,
    children,
}: DetailTerminalStateProps) => (
    <Column>
        <Column gap={20} padding={20}>
            {artwork}
            <Column>
                <H3 data-testid="@trading/transaction/detail/status">{title}</H3>
                <Paragraph
                    typographyStyle="body-sm"
                    intent="neutral"
                    priority="secondary"
                    textWrap="pretty"
                >
                    {description}
                </Paragraph>
            </Column>
            {action}
        </Column>
        {children}
    </Column>
);
