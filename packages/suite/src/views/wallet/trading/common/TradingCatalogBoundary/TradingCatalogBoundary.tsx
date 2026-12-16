import { type ReactNode, useState } from 'react';

import { motion } from 'framer-motion';

import { selectTradeServerEnvironment } from '@suite/settings';
import { TradingEnvironmentWarning } from '@suite/trading';
import { type GuardedQuery, QueryBoundary, getQueriesState } from '@suite-common/react-query';
import { Column, motionEasing } from '@trezor/components';

import { useSelector } from '#src/hooks/suite/useSelector';

import { TradingCatalogError } from './TradingCatalogError';
import { TradingFormSkeleton } from './TradingFormSkeleton/TradingFormSkeleton';

const FORM_FRAME_STYLE = { width: '100%' } as const;

type TradingCatalogBoundaryProps = {
    catalogQueries: readonly GuardedQuery[];
    children: ReactNode;
};

export const TradingCatalogBoundary = ({
    catalogQueries,
    children,
}: TradingCatalogBoundaryProps) => {
    const tradeServerEnvironment = useSelector(selectTradeServerEnvironment);
    const [shouldAnimateEntering] = useState(
        () => getQueriesState(catalogQueries).status !== 'success',
    );

    return (
        <Column gap={16} width="100%" maxWidth={400} alignSelf="center" alignItems="stretch">
            <TradingEnvironmentWarning tradingEnvironment={tradeServerEnvironment} />
            <QueryBoundary
                queries={catalogQueries}
                pendingFallback={<TradingFormSkeleton />}
                renderError={retry => <TradingCatalogError onRetry={retry} />}
            >
                <motion.div
                    initial={shouldAnimateEntering ? { opacity: 0 } : false}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.2, ease: motionEasing.enter }}
                    style={FORM_FRAME_STYLE}
                >
                    {children}
                </motion.div>
            </QueryBoundary>
        </Column>
    );
};
