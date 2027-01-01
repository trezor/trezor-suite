import { type ReferralApiFetchDep } from './api/createReferralApiFetch';
import { referralProgramSchema } from './referAFriendSchemas';
import { referAFriendActions } from './referAFriendSlice';
import { type ReferralDispatchDep } from './referralAction';

export type FetchReferralProgramDeps = ReferralDispatchDep & ReferralApiFetchDep;

export type FetchReferralProgram = () => Promise<void>;

export type FetchReferralProgramDep = { fetchReferralProgram: FetchReferralProgram };

export const createFetchReferralProgram =
    (deps: FetchReferralProgramDeps): FetchReferralProgram =>
    async () => {
        deps.dispatch(referAFriendActions.programRequested());

        const result = await deps.referralApiFetch({
            method: 'GET',
            endpoint: 'v1/program',
        });

        if (!result.success) {
            deps.dispatch(referAFriendActions.programFailed(result.error));

            return;
        }

        const programResult = referralProgramSchema.safeParse(result.payload);

        if (!programResult.success) {
            // Program data is public, nothing sensitive, we can dump it to Sentry as is.
            console.error('Referral API: invalid GET v1/program response', result.payload);

            deps.dispatch(
                referAFriendActions.programFailed({ message: 'Invalid program response' }),
            );

            return;
        }

        deps.dispatch(referAFriendActions.programLoaded(programResult.data));
    };

export const injectFetchReferralProgram = (services: {
    referAFriend: FetchReferralProgramDep;
}): FetchReferralProgramDep => ({
    fetchReferralProgram: services.referAFriend.fetchReferralProgram,
});
