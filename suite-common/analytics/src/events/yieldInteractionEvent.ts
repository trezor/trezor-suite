import { EventType } from '../constants';
import type { AttributeDef, EventDef } from '../eventDefinition';

export type FeeEstimationFailure =
    | 'compose-rejected'
    | 'preparation-failed'
    | 'invalid-estimate'
    | 'estimation-failed'
    | 'unexpected';

type Attributes = {
    element: AttributeDef<
        | 'apy-tooltip'
        | 'how-it-works'
        | 'earn-dashboard-claim-rewards'
        | 'in-a-nutshell-process-tab'
        | 'withdraw-unit-toggle'
        | 'amount-currency-toggle'
        | 'deposit-max'
        | 'withdraw-max'
        | 'wrap-max'
        | 'unwrap-max'
        | 'pending-tx-open'
        | 'feedback-submit'
        | 'insufficient-funds-banner'
        | 'allowance-error-banner'
        | 'allowance-retry'
        | 'fee-estimation-error-banner'
        | 'fee-unavailable-banner'
        | 'fee-estimation-retry'
        | 'fee-estimation-recovered'
    >;
    value?: AttributeDef<string>;
    feeFailure?: AttributeDef<FeeEstimationFailure>;
    networkSymbol?: AttributeDef<string>;
    vaultId?: AttributeDef<string>;
    tokenSymbols?: AttributeDef<string[]>;
};

export const yieldInteractionEvent: EventDef<Attributes, EventType.YieldInteraction> = {
    name: EventType.YieldInteraction,
    descriptionTrigger:
        'Low-level UI interactions inside yield and wrapped-native forms (tooltips, help sheets, educational modal tab expansions, max toggles). Mobile Earn also reports fee error banner presentation, explicit retry and usable recovery across staking, yield and wrap/unwrap forms; these fee elements are UI state transitions, not transaction outcomes.',
    changelog: [
        { version: '26.5.2', notes: 'added' },
        { version: '26.7.1', notes: 'moved to suite-common, reported from mobile as well' },
        {
            version: '26.11.0',
            notes: 'Mobile reports APY detail presentation once per opening, matching the desktop APY interaction.',
        },
        {
            version: '26.11.0',
            notes: 'Reused for mobile Earn fee error banners, retry and recovery; no new event or attributes.',
        },
        {
            version: '27.1.0',
            notes: 'added `feeFailure` for mobile staking fee estimation errors',
        },
    ],

    attributes: {
        element: {
            description:
                'Which UI element the user interacted with — e.g. `apy-tooltip` = APY breakdown tooltip/alert, `how-it-works` = yield info modal (desktop), `earn-dashboard-claim-rewards` = claimable-rewards section on the mobile earn dashboard, `in-a-nutshell-process-tab` = deposit/withdraw/claim process timeline (modal tab on desktop, info bottom sheet on mobile), `withdraw-unit-toggle` = asset/shares input switch, `amount-currency-toggle` = crypto/fiat amount input switch (any yield amount form; no `vaultId` on the standalone wrap/unwrap forms, which are not tied to a vault), `insufficient-funds-banner` = get-token button. The max-button values name the form the button belongs to: `deposit-max` / `withdraw-max` cover the deposit and withdraw forms including their in-flow wrap/unwrap steps, while `wrap-max` / `unwrap-max` are the standalone wrap/unwrap pages (no `vaultId`). Mobile Earn fee elements: `fee-estimation-error-banner` = fee preparation failed; `fee-unavailable-banner` = the selected fee cannot be used (e.g. insufficient funds or reserve); `fee-estimation-retry` = explicit retry; `fee-estimation-recovered` = the fee becomes usable after a failure. Initial success is not reported. Failures are deduplicated until explicit retry or recovery, including across transient invalid input or screen blur. Fee events contain no wallet identifiers, amounts, raw error text or vaultId, including in vault forms.',
            changelog: [
                { version: '26.5.2', notes: 'added' },
                {
                    version: '26.7.1',
                    notes: 'added `earn-dashboard-claim-rewards` value (mobile)',
                },
                {
                    version: '26.8.0',
                    notes: 'added `amount-currency-toggle`, `wrap-max`, `unwrap-max` values (desktop)',
                },
                {
                    version: '26.8.1',
                    notes: '`wrap-max` / `unwrap-max` / `amount-currency-toggle` reported from mobile as well; mobile now also reports `deposit-max` from the approval and in-flow wrap steps and `withdraw-max` from the in-flow unwrap step, which previously reported no max event',
                },
                {
                    version: '26.11.0',
                    notes: '`pending-tx-open` also reports explicit mobile explorer opens from yield pending sheets; automatic sheet presentation is not an interaction',
                },
                {
                    version: '26.11.0',
                    notes: 'Added mobile Earn fee error banner, retry and recovery elements.',
                },
                {
                    version: '27.1.0',
                    notes: 'Removed `show-more-accounts`: the desktop Earn dashboard no longer has a "Show more" button.',
                },
            ],
        },
        value: {
            description:
                'Optional sub-identifier — for `how-it-works`: the screen it was opened from (`yield-deposit` | `yield-withdraw` | `vault-detail`); for `in-a-nutshell-process-tab`: `deposit` | `withdraw` | `claim`; for `withdraw-unit-toggle`: the unit being switched to (`asset` = underlying deposit token, `shares` = vault receipt token); for `amount-currency-toggle`: the input unit being switched to (`crypto` | `fiat`); for `withdraw-max`: the current unit (`asset` | `shares`); for `pending-tx-open`: the pending tx type (`approve` | `revoke` | `deposit` | `withdraw` | `redeem` | `claim` | `wrap` | `unwrap`), opening in-app details on desktop or the explorer on mobile; for `deposit-max`: the active vault deposit step (`wrap` | `approve` | `deposit`); omitted for `wrap-max` and `unwrap-max`. For the mobile fee elements only: the same operation label as `transaction/broadcast-status` (`stake` | `unstake` | `claim` | `approve` | `revoke` | `merkl-claim` | `yield-deposit` | `yield-withdraw` | `yield-redeem` | `wrap` | `unwrap`); no numeric fee values.',
            changelog: [
                { version: '26.5.2', notes: 'added' },
                {
                    version: '26.8.0',
                    notes: 'added `amount-currency-toggle` values (`crypto` | `fiat`)',
                },
                {
                    version: '26.11.0',
                    notes: 'Fee elements use the fixed mobile Earn operation as value.',
                },
                {
                    version: '26.12.0',
                    notes: 'added `vault-detail` value for `how-it-works` (desktop)',
                },
                {
                    version: '27.1.0',
                    notes: 'Desktop and mobile report the step for `deposit-max`. Earlier versions omitted this value.',
                },
            ],
        },
        feeFailure: {
            description:
                'Mobile only, on `fee-estimation-error-banner` for stake, unstake and claim: `compose-rejected` (the compose request failed), `preparation-failed` (the transaction could not be prepared), `invalid-estimate` (the returned estimate was invalid), `estimation-failed` (any other estimation error), `unexpected` (no fee was returned or the result could not be processed).',
            changelog: [{ version: '27.1.0', notes: 'added' }],
        },
        networkSymbol: {
            changelog: [
                { version: '26.5.2', notes: 'added' },
                { version: '26.12.0', notes: 'Reported with yield claim feedback.' },
            ],
        },
        vaultId: {
            description: 'Internal vault identifier (vault.id), when in vault context',
            changelog: [{ version: '26.5.2', notes: 'added' }],
        },
        tokenSymbols: {
            description: 'Distinct reward token symbols for yield claim feedback',
            changelog: [{ version: '26.12.0', notes: 'added' }],
        },
    },
};
