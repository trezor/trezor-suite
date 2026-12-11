import { createFeatureFeedbackSlice } from '@suite-common/feedback';
import type { FeedbackFeatureName } from '@suite-native/settings';

const featureFeedbackSlice = createFeatureFeedbackSlice<FeedbackFeatureName>();

export const { featureUsed, feedbackRequested, feedbackDismissed } = featureFeedbackSlice.actions;
export const featureFeedbackReducer = featureFeedbackSlice.reducer;
export const featureFeedbackInitialState = featureFeedbackSlice.getInitialState();
