import { type WalletDescriptor } from '@trezor/device-utils';
import { ok } from '@trezor/type-utils';
import { type z } from '@trezor/zod';

import { type ReferralApiFetchDep } from './api/createReferralApiFetch';
import { referralAccountSchema, referralVouchersResponseSchema } from './referAFriendSchemas';
import { referAFriendActions } from './referAFriendSlice';
import {
    type ReferralActionResult,
    type ReferralDispatchDep,
    type RemoveReferralKeyFromSessionDep,
} from './referralAction';
import { type ReferralKey } from './referralKey';

export type SyncReferralAccountDeps = ReferralDispatchDep &
    ReferralApiFetchDep &
    RemoveReferralKeyFromSessionDep;
type SyncReferralAccountParams = {
    walletDescriptor: WalletDescriptor;
    referralKey: ReferralKey;
} & ({ mode: 'refresh' } | { mode: 'join'; onReferralLinkAvailable: () => void });

export type SyncReferralAccount = (
    params: SyncReferralAccountParams,
) => Promise<ReferralActionResult>;

export type SyncReferralAccountDep = { syncReferralAccount: SyncReferralAccount };

/**
 * A mismatch is reported to Sentry (via console.error), but the payload is still used as is,
 * so a backend change degrades the page instead of blocking it completely.
 */
const parseReferralResponseTolerantly = <Schema extends z.ZodType>(
    schema: Schema,
    payload: unknown,
    endpointLabel: string,
): z.output<Schema> => {
    const parseResult = schema.safeParse(payload);

    if (parseResult.success) return parseResult.data;

    // Only paths (property keys) + issue codes are reported (not values, they may contain codes & amounts.
    const issueSummary = parseResult.error.issues
        .map(({ path, code }) => `${path.join('.')}: ${code}`)
        .join('; ');
    console.error(`Referral API: invalid ${endpointLabel} response (${issueSummary})`);

    // Intentional unsafe typecasting for non-conforming payload.
    return payload as z.output<Schema>;
};

// Only an explicit join grants consent to create an account. Refresh never creates one.
export const createSyncReferralAccount =
    (deps: SyncReferralAccountDeps): SyncReferralAccount =>
    async params => {
        const { walletDescriptor, referralKey } = params;
        const accountResult = await deps.referralApiFetch({
            method: 'GET',
            endpoint: 'v1/account',
            referralKey,
        });

        if (!accountResult.success) {
            if (params.mode === 'refresh') {
                deps.dispatch(
                    referAFriendActions.accountFailed({
                        walletDescriptor,
                        error: accountResult.error,
                    }),
                );
            }

            return accountResult;
        }

        let account = parseReferralResponseTolerantly(
            referralAccountSchema,
            accountResult.payload,
            'GET v1/account',
        );

        if (params.mode === 'join' && account.status !== 'active') {
            const created = await deps.referralApiFetch({
                method: 'POST',
                endpoint: 'v1/account',
                referralKey,
            });

            if (!created.success) return created;

            account = parseReferralResponseTolerantly(
                referralAccountSchema,
                created.payload,
                'POST v1/account',
            );
        }

        switch (account.status) {
            case 'none':
                // The backend does not know the account, offer joining again with the same key.
                deps.dispatch(
                    referAFriendActions.setReferralLink({
                        walletDescriptor,
                        code: null,
                        shareUrl: null,
                    }),
                );

                deps.dispatch(
                    referAFriendActions.accountLoaded({
                        walletDescriptor,
                        account,
                        vouchers: null,
                    }),
                );

                return ok(undefined);
            case 'left':
            case 'suspended':
                // Program was left on another device, or suspended by the administrator, then forget everything including the key.
                deps.removeReferralKeyFromSession(walletDescriptor);

                deps.dispatch(referAFriendActions.removeReferralWallet({ walletDescriptor }));

                deps.dispatch(
                    referAFriendActions.accountLoaded({
                        walletDescriptor,
                        account,
                        vouchers: null,
                    }),
                );

                return ok(undefined);
            case 'active':
                break;
        }

        deps.dispatch(
            referAFriendActions.setReferralLink({
                walletDescriptor,
                code: account.code,
                shareUrl: account.shareUrl,
            }),
        );

        if (params.mode === 'join') {
            params.onReferralLinkAvailable();
        }

        const vouchersResult = await deps.referralApiFetch({
            method: 'GET',
            endpoint: 'v1/vouchers',
            referralKey,
        });

        if (!vouchersResult.success) {
            deps.dispatch(
                referAFriendActions.accountFailed({
                    walletDescriptor,
                    error: vouchersResult.error,
                }),
            );

            return vouchersResult;
        }

        const { vouchers } = parseReferralResponseTolerantly(
            referralVouchersResponseSchema,
            vouchersResult.payload,
            'GET v1/vouchers',
        );

        deps.dispatch(
            referAFriendActions.accountLoaded({
                walletDescriptor,
                account,
                // For normal payloads, zod schema takes care of string to number conversion.
                // But if payload is invalid, zod passes it unparsed, so we need to at least convert the strings to numbers here.
                vouchers: vouchers.map(voucher => ({ ...voucher, amount: Number(voucher.amount) })),
            }),
        );

        return ok(undefined);
    };
