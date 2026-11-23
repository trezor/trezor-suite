import { type ReactNode, useRef, useState } from 'react';

import { type Rating, ratingOptions } from '@suite-common/feedback';
import { Card, Column, Flex, H3, IconCircle, Paragraph, Row } from '@trezor/components';
import { CheckIcon } from '@trezor/icons';
import { EmojiRatingSelector } from '@trezor/product-components';

import { FeedbackFormModal } from './FeedbackFormModal';

type FeedbackCardView = 'form' | 'success';
type FeedbackCardState = FeedbackCardView | 'sending' | 'failed';

export type FeedbackCardProps = {
    heading: ReactNode;
    description?: ReactNode;
    submitLabel: ReactNode;
    cancelLabel: ReactNode;
    successHeading: ReactNode;
    successDescription: ReactNode;
    onSubmit: (rating: Rating, description: string) => void | Promise<void>;
    onRatingSelect?: (rating: Rating) => void;
    defaultView?: FeedbackCardView;
    /** Puts the ratings under the heading instead of across the card from it. */
    isStacked?: boolean;
};

export const FeedbackCard = ({
    heading,
    description,
    submitLabel,
    cancelLabel,
    successHeading,
    successDescription,
    onSubmit,
    onRatingSelect,
    defaultView = 'form',
    isStacked = false,
}: FeedbackCardProps) => {
    const [rating, setRating] = useState<Rating | undefined>();
    const [feedbackText, setFeedbackText] = useState('');
    const [state, setState] = useState<FeedbackCardState>(defaultView);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const submissionPending = useRef(false);

    const isFormValid = rating !== undefined && feedbackText.trim().length > 0;

    const handleRatingSelect = (selectedRating: Rating) => {
        if (submissionPending.current || selectedRating === rating) return;

        setRating(selectedRating);
        onRatingSelect?.(selectedRating);
    };

    const handleCancel = () => {
        setIsFormOpen(false);
        if (submissionPending.current) return;

        setRating(undefined);
        setFeedbackText('');
        setState('form');
    };

    const handleSubmit = async () => {
        if (!isFormValid || submissionPending.current) return;

        submissionPending.current = true;
        setState('sending');

        try {
            await onSubmit(rating, feedbackText);
            setState('success');
        } catch {
            setState('failed');
        } finally {
            submissionPending.current = false;
        }
    };

    if (state === 'success') {
        return (
            <Card>
                <Row gap={20} margin={{ vertical: 8 }}>
                    <IconCircle icon={CheckIcon} size={40} />
                    <Column gap={8}>
                        <H3 data-testid="@feedback/card/success-heading">{successHeading}</H3>
                        <Paragraph typographyStyle="body-sm">{successDescription}</Paragraph>
                    </Column>
                </Row>
            </Card>
        );
    }

    return (
        <>
            <Card>
                <Flex
                    direction={isStacked ? 'column' : 'row'}
                    gap={16}
                    justifyContent={isStacked ? 'flex-start' : 'space-between'}
                    alignItems={isStacked ? 'flex-start' : 'center'}
                    flexWrap="wrap"
                >
                    <H3 typographyStyle="body-md-strong">{heading}</H3>

                    <EmojiRatingSelector
                        options={ratingOptions}
                        value={rating}
                        onChange={selectedRating => {
                            handleRatingSelect(selectedRating);
                            setIsFormOpen(true);
                        }}
                        data-testid="@feedback/card/rating"
                    />
                </Flex>
            </Card>

            {isFormOpen && rating !== undefined && (
                <FeedbackFormModal
                    heading={heading}
                    description={description}
                    submitLabel={submitLabel}
                    cancelLabel={cancelLabel}
                    rating={rating}
                    feedbackText={feedbackText}
                    isSubmitDisabled={!isFormValid}
                    isSubmitting={state === 'sending'}
                    hasSubmissionError={state === 'failed'}
                    onRatingSelect={handleRatingSelect}
                    onFeedbackTextChange={setFeedbackText}
                    onSubmit={() => void handleSubmit()}
                    onCancel={handleCancel}
                />
            )}
        </>
    );
};
