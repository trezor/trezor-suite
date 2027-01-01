import { type ReactNode } from 'react';

import { Row, StepList, type StepListItemState, Text } from '@trezor/components';

type DetailStepProps = {
    state: StepListItemState;
    title: ReactNode;
    children?: ReactNode;
    doneContent?: ReactNode;
};

export const DetailStep = ({ state, title, children, doneContent }: DetailStepProps) => {
    const isActive = state === 'active';

    return (
        <StepList.Item
            state={state}
            isLoading={isActive}
            title={
                <Row justifyContent="space-between" gap={12}>
                    <Text data-testid={isActive ? '@trading/transaction/detail/status' : undefined}>
                        {title}
                    </Text>
                    {state === 'done' && doneContent}
                </Row>
            }
        >
            {state !== 'done' && children}
        </StepList.Item>
    );
};
