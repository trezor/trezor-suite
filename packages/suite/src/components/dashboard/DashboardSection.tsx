import { type HTMLAttributes, type ReactElement, type Ref, forwardRef } from 'react';

import { Column, H3, Row, Text } from '@trezor/components';

type DashboardSectionProps = HTMLAttributes<HTMLDivElement> & {
    heading?: ReactElement;
    subheading?: ReactElement;
    actions?: ReactElement;
    areActionsBelowSubheading?: boolean;
    'data-testid'?: string;
};

export const DashboardSection = forwardRef(
    (
        {
            heading,
            subheading,
            actions,
            areActionsBelowSubheading = false,
            children,
            'data-testid': dataTestId,
            ...rest
        }: DashboardSectionProps,
        ref: Ref<HTMLDivElement>,
    ) => {
        const renderHeader = heading || subheading || actions;
        const actionsNode = actions ? <div>{actions}</div> : null;

        return (
            <div ref={ref} {...rest}>
                <Column data-testid={dataTestId} gap={16}>
                    {renderHeader && (
                        <Column width="100%" gap={2}>
                            <Row as="header" justifyContent="space-between" flexWrap="wrap" gap={8}>
                                {heading && (
                                    <H3>
                                        <Row
                                            data-testid="@dashboard/dashboard-section/heading"
                                            as="span"
                                        >
                                            {heading}
                                        </Row>
                                    </H3>
                                )}

                                {!areActionsBelowSubheading && actionsNode}
                            </Row>
                            {subheading && (
                                <Text intent="neutral" priority="secondary">
                                    {subheading}
                                </Text>
                            )}
                            {areActionsBelowSubheading && actionsNode}
                        </Column>
                    )}
                    <div>{children}</div>
                </Column>
            </div>
        );
    },
);
