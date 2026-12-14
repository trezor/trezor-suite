import { Translation } from '@suite/intl';
import { Card, Column, H3, Paragraph, Row, StepList, TextButton } from '@trezor/components';

import { ExperimentalFeaturesStep } from './ExperimentalFeaturesStep/ExperimentalFeaturesStep';
import { MessagingKeyStep } from './MessagingKeyStep/MessagingKeyStep';
import { RelaysStep } from './RelaysStep/RelaysStep';
import { SuiteSyncStep } from './SuiteSyncStep/SuiteSyncStep';

export type ContactsSetupCardProps = {
    /** Absent while the contacts list cannot work yet. */
    onHide?: () => void;
};

/** The steps of the contacts setup, in the order they depend on each other. */
export const ContactsSetupCard = ({ onHide }: ContactsSetupCardProps) => (
    <Card data-testid="@contacts/setup">
        <Column gap={16} alignItems="stretch">
            <Row justifyContent="space-between" alignItems="flex-start" gap={16}>
                <Column gap={4} alignItems="flex-start">
                    <H3>
                        <Translation id="TR_CONTACTS_SETUP_TITLE" />
                    </H3>
                    <Paragraph typographyStyle="body-sm" intent="neutral" priority="secondary">
                        <Translation id="TR_CONTACTS_SETUP_DESCRIPTION" />
                    </Paragraph>
                </Column>
                {onHide !== undefined && (
                    <TextButton size="small" onClick={onHide} data-testid="@contacts/setup/hide">
                        <Translation id="TR_CONTACTS_SETUP_HIDE" />
                    </TextButton>
                )}
            </Row>
            <StepList isOrdered bulletSize="medium" gap={24} titleGap={4} bulletGap={12}>
                <SuiteSyncStep />
                <ExperimentalFeaturesStep />
                <RelaysStep />
                <MessagingKeyStep />
            </StepList>
        </Column>
    </Card>
);
