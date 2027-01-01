import { EventType } from '../constants';
import type { AttributeDef, EventDef } from '../eventDefinition';

export type StakingNavigateFrom =
    | 'sidebar'
    | 'account/navigation'
    | 'account/banner'
    | 'asset-detail/banner'
    | 'earn-positions'
    | 'account/tradebox'
    | 'dashboard/assets'
    | 'dashboard/staking-dashboard/staking-max'
    | 'dashboard/staking-dashboard/staked-but-insufficient-funds'
    | 'dashboard/staking-dashboard/staking-active'
    | 'dashboard/staking-dashboard/insufficient-funds'
    | 'dashboard/staking-dashboard/staking-inactive'
    | 'choose-account-sheet'
    | 'enable-network-sheet'
    | 'unknown';

type Attributes = {
    action: AttributeDef<'navigate' | 'cancel'>;
    from: AttributeDef<StakingNavigateFrom>;
    networkSymbol?: AttributeDef<string>;
};

export const stakingNavigateEvent: EventDef<Attributes, EventType.StakingNavigate> = {
    name: EventType.StakingNavigate,
    descriptionTrigger:
        'Fired when the user navigates to staking, opens a staking position or dismisses a staking entry point.',
    changelog: [
        { version: '25.4.0', notes: 'added' },
        {
            version: '25.12.0',
            notes: `\`dashboard/staking-dashboard\` changed
                | 'dashboard/staking-dashboard/staking-outdated-provider'
                | 'dashboard/staking-dashboard/staking-max'
                | 'dashboard/staking-dashboard/staked-but-insufficient-funds'
                | 'dashboard/staking-dashboard/staking-active'
                | 'dashboard/staking-dashboard/insufficient-funds'
                | 'dashboard/staking-dashboard/staking-inactive'`,
        },
        {
            version: '26.7.0',
            notes: 'added dashboard/staking-dashboard/staking-remaining-votes value',
        },
        {
            version: '26.11.0',
            notes: 'Shared by desktop and mobile with the same dashboard state origins; mobile sheet cancellations identify their origin.',
        },
        {
            version: '26.11.0',
            notes: 'added asset-detail/banner value (desktop)',
        },
        {
            version: '27.1.0',
            notes: 'The desktop Earn dashboard lists one row per opportunity, as mobile does: the row reports the same dashboard/staking-dashboard/* state and a dismissed account choice reports choose-account-sheet. Removed dashboard/staking-dashboard/staking-outdated-provider and dashboard/staking-dashboard/staking-remaining-votes, which only the former desktop table reported.',
        },
    ],

    attributes: {
        action: {
            changelog: [{ version: '25.4.0', notes: 'added' }],
            description:
                'User action: `navigate` when proceeding to staking, `cancel` when dismissing the navigation',
        },
        from: {
            changelog: [
                { version: '25.4.0', notes: 'added' },
                { version: '25.12.0', notes: 'dashboard/staking-dashboard changed in 25.12' },
                {
                    version: '26.7.0',
                    notes: 'added dashboard/staking-dashboard/staking-remaining-votes value',
                },
                {
                    version: '26.11.0',
                    notes: 'Aligned mobile dashboard origins; added choose-account-sheet, enable-network-sheet and unknown.',
                },
                {
                    version: '26.11.0',
                    notes: 'added asset-detail/banner value (desktop)',
                },
                { version: '27.1.0', notes: 'Added `earn-positions` on desktop.' },
                {
                    version: '27.1.0',
                    notes: 'Removed staking-outdated-provider and staking-remaining-votes; desktop reports choose-account-sheet as well.',
                },
            ],
            description:
                'Navigation origin. Shared dashboard states use dashboard/staking-dashboard/* on both platforms. Dismissing the account choice uses choose-account-sheet on both platforms. Native network activation uses enable-network-sheet, for its cancellation and its success. Mobile staking rows use account/navigation. Unknown means the state could not be classified. Desktop also has sidebar, account and asset-detail/banner (staking banner on the Home asset detail) origins. `earn-positions` identifies a staking card opened from My positions on desktop.',
        },
        networkSymbol: {
            changelog: [{ version: '25.4.0', notes: 'added' }],
            description: 'The blockchain network symbol for staking (e.g., `eth`, `ada`, `sol`)',
        },
    },
};
