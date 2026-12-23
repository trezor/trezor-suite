import { type ReactNode } from 'react';

import { ContextMessage } from '@suite/message-system';
import { Context } from '@suite-common/message-system';
import { Column } from '@trezor/components';

type FormLayoutProps = {
    children: ReactNode;
    'data-testid': string;
};

export const FormLayout = ({ children, 'data-testid': dataTestId }: FormLayoutProps) => (
    <Column
        gap={16}
        width="100%"
        maxWidth={400}
        alignSelf="center"
        alignItems="stretch"
        data-testid={dataTestId}
    >
        {children}
        <ContextMessage context={Context.getLegal('gateway')} />
    </Column>
);
