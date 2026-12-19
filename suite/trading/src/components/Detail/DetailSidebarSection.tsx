import { type ReactNode } from 'react';

import { Column } from '@trezor/components';

type DetailSidebarSectionProps = {
    children: ReactNode;
};

export const DetailSidebarSection = ({ children }: DetailSidebarSectionProps) => (
    <Column gap={24} padding={{ horizontal: 24 }}>
        {children}
    </Column>
);
