import { type ReactNode, useState } from 'react';

import { motion } from 'framer-motion';

import { type GuardedQuery, QueryBoundary, getQueriesState } from '@suite-common/react-query';
import { motionEasing } from '@trezor/components';

import { TradingCatalogError } from './TradingCatalogError';
import { TradingFormSkeleton } from './TradingFormSkeleton/TradingFormSkeleton';

const FORM_FRAME_STYLE = { width: '100%', maxWidth: 400, alignSelf: 'center' } as const;

type TradingCatalogBoundaryProps = {
    catalogQueries: readonly GuardedQuery[];
    children: ReactNode;
};

export const TradingCatalogBoundary = ({
    catalogQueries,
    children,
}: TradingCatalogBoundaryProps) => {
    const [shouldAnimateEntering] = useState(
        () => getQueriesState(catalogQueries).status !== 'success',
    );

    return (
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
    );
};
