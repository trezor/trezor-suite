import { type ReactNode } from 'react';

import { Grid } from '@trezor/components';

import { useLayoutSize } from '#src/hooks/suite/useLayoutSize';

type EarnPositionBalanceCardActionsProps = {
    children?: ReactNode;
};

export const EarnPositionBalanceCardActions = ({
    children,
}: EarnPositionBalanceCardActionsProps) => {
    const { isBelowTablet } = useLayoutSize();

    return (
        <Grid columns={isBelowTablet ? 1 : 2} gap={isBelowTablet ? 12 : 8}>
            {children}
        </Grid>
    );
};
