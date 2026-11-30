import { type ReactNode } from 'react';

import { type WrappedNativeFlowType } from '@suite-common/wallet-core';

import { EarnFlowComplete } from '#src/components/earn/common/EarnFlowComplete';
import { EarnFlowStatusCard } from '#src/components/earn/common/EarnFlowStatusCard';

import { useExitWrappedNativeFlow } from './useExitWrappedNativeFlow';

type WrappedNativeFlowCompleteProps = {
    flow: WrappedNativeFlowType;
    heading: ReactNode;
    description: ReactNode;
    children: ReactNode;
};

export const WrappedNativeFlowComplete = ({
    flow,
    heading,
    description,
    children,
}: WrappedNativeFlowCompleteProps) => {
    const exitFlow = useExitWrappedNativeFlow(flow);

    return (
        <EarnFlowComplete
            heading={heading}
            description={description}
            onBack={() => exitFlow('continue')}
        >
            <EarnFlowStatusCard>{children}</EarnFlowStatusCard>
        </EarnFlowComplete>
    );
};
