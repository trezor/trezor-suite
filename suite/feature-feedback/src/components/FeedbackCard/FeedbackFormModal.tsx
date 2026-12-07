import { type ReactNode } from 'react';

import { Translation } from '@suite/intl';
import { type Rating, ratingOptions } from '@suite-common/feedback';
import { Column, Modal, Paragraph, Textarea } from '@trezor/components';
import { EmojiRatingSelector } from '@trezor/product-components';

export type FeedbackFormModalProps = {
    heading: ReactNode;
    description?: ReactNode;
    submitLabel: ReactNode;
    cancelLabel: ReactNode;
    rating: Rating;
    feedbackText: string;
    isSubmitDisabled: boolean;
    isSubmitting: boolean;
    hasSubmissionError: boolean;
    onRatingSelect: (rating: Rating) => void;
    onFeedbackTextChange: (feedbackText: string) => void;
    onSubmit: () => void;
    onCancel: () => void;
};

export const FeedbackFormModal = ({
    heading,
    description,
    submitLabel,
    cancelLabel,
    rating,
    feedbackText,
    isSubmitDisabled,
    isSubmitting,
    hasSubmissionError,
    onRatingSelect,
    onFeedbackTextChange,
    onSubmit,
    onCancel,
}: FeedbackFormModalProps) => (
    <Modal
        heading={heading}
        width={480}
        onCancel={onCancel}
        bottomContent={
            <>
                <Modal.Button
                    isDisabled={isSubmitDisabled}
                    isLoading={isSubmitting}
                    onClick={onSubmit}
                    data-testid="@feedback/form-modal/submit-button"
                >
                    {submitLabel}
                </Modal.Button>
                <Modal.Button intent="neutral" priority="secondary" onClick={onCancel}>
                    {cancelLabel}
                </Modal.Button>
            </>
        }
    >
        <Column gap={16}>
            <EmojiRatingSelector
                options={ratingOptions}
                value={rating}
                onChange={onRatingSelect}
                isDisabled={isSubmitting}
            />

            {description && <Paragraph typographyStyle="body-sm">{description}</Paragraph>}

            <Textarea
                rows={3}
                readOnly={isSubmitting}
                hasError={hasSubmissionError}
                bottomText={
                    hasSubmissionError ? <Translation id="TR_GUIDE_FEEDBACK_ERROR" /> : undefined
                }
                value={feedbackText}
                onChange={e => onFeedbackTextChange(e.target.value)}
                characterCount
                maxLength={1000}
                data-testid="@feedback/form-modal/textarea"
            />
        </Column>
    </Modal>
);
