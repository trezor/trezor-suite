import { type ReactNode, useId } from 'react';

import { Translation } from '@suite/intl';
import { Button, Column, Paragraph, Row } from '@trezor/components';

type DetailsConfirmStepProps = {
    question: ReactNode;
    confirmLabel: ReactNode;
    onConfirm: () => void;
    onCancel: () => void;
    'data-testid'?: string;
};

/**
 * Asks once more before a change that alters the totals. The buttons are grouped under the
 * question, so a screen reader reads the question when focus lands on "Cancel".
 */
export const DetailsConfirmStep = ({
    question,
    confirmLabel,
    onConfirm,
    onCancel,
    'data-testid': dataTest,
}: DetailsConfirmStepProps) => {
    const questionId = useId();

    return (
        <div role="group" aria-labelledby={questionId}>
            <Column gap={12} alignItems="flex-start">
                <Paragraph typographyStyle="body-sm" color="contentSecondary">
                    <span id={questionId}>{question}</span>
                </Paragraph>
                <Row gap={8}>
                    <Button size="small" intent="neutral" priority="secondary" onClick={onCancel}>
                        <Translation id="TR_NS_CANCEL" />
                    </Button>
                    <Button
                        size="small"
                        intent="critical"
                        onClick={onConfirm}
                        data-testid={dataTest}
                    >
                        {confirmLabel}
                    </Button>
                </Row>
            </Column>
        </div>
    );
};
