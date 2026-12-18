import {
    type AttributeDef,
    type EarnDeviceStatus,
    type EventDef,
    deviceStatusAttribute,
} from '@suite-common/analytics';
import type { EarnAnalyticsStep, EarnModalAction } from '@suite-common/suite-types';

import { EventType } from '../constants';

type Attributes = {
    action: AttributeDef<EarnModalAction>;
    deviceStatus?: AttributeDef<EarnDeviceStatus>;
    step: AttributeDef<
        Extract<
            EarnAnalyticsStep,
            | 'staking-dashboard'
            | 'staking-position'
            | 'stake-in-a-nutshell-modal'
            | 'funds-maintained-modal'
            | 'stake-form-modal'
        >
    >;
    networkSymbol?: AttributeDef<string>;
    currency?: AttributeDef<'crypto' | 'fiat'>;
    votingDelegation?: AttributeDef<string>;
};

export const stakingUpdateProviderEvent: EventDef<Attributes, EventType.StakingUpdateProvider> = {
    name: EventType.StakingUpdateProvider,
    descriptionTrigger:
        'User navigates through the staking provider update flow, with tracking at each step of the process',
    changelog: [
        { version: '25.12.0', notes: 'added' },
        {
            version: '27.1.0',
            notes: 'a Tron vote opened from the staking position page reports under this event with step `staking-position`, as the Tron vote form already did: a vote changes the representatives like a provider update',
        },
    ],

    attributes: {
        deviceStatus: deviceStatusAttribute,
        action: {
            changelog: [
                { version: '25.12.0', notes: 'added' },
                {
                    version: '26.3.0',
                    notes: 'action values changed to `continue` | `cancel` | `close`',
                },
            ],
            description:
                'User action: `continue` to proceed, `cancel` to abort, `close` to exit the dialog',
        },
        step: {
            changelog: [
                { version: '25.12.0', notes: 'added' },
                { version: '27.1.0', notes: 'added `staking-position` value (desktop)' },
            ],
            description:
                'Current step in the provider update flow: `staking-dashboard` (the Earn dashboard), `staking-position` (the staking position page, on Tron also when a vote is opened there), `stake-in-a-nutshell-modal`, `funds-maintained-modal`, or `stake-form-modal`',
        },
        networkSymbol: {
            changelog: [{ version: '25.12.0', notes: 'added' }],
            description: 'The blockchain network symbol for staking (e.g., `eth`, `dot`, `ada`)',
        },
        currency: {
            changelog: [{ version: '25.12.0', notes: 'added' }],
            description:
                'Currency type: `crypto` for cryptocurrency amount, `fiat` for fiat currency conversion',
        },
        votingDelegation: {
            changelog: [
                { version: '25.12.0', notes: 'added' },
                {
                    version: '26.7.0',
                    notes: 'for Tron, carries the Super Representative address of a Suite-offered representative, or `custom` for a user-entered one',
                },
                {
                    version: '26.9.0',
                    notes: 'added `current` for Cardano, reported when the delegation already registered on-chain is kept',
                },
                {
                    version: '26.10.0',
                    notes: 'added `abstain` for Cardano; reported from the `stake-form-modal` step instead of `funds-maintained-modal`, where the selection moved',
                },
                {
                    version: '26.10.0',
                    notes: 'for Tron, carries a comma-separated list with one entry per voted representative: the Super Representative address, or `custom` for a user-entered one',
                },
            ],
            description:
                'Voting delegation provider: `abstain` for the default abstain vote, `everstake` for Everstake provider, `another_drep` for other delegation providers, `current` to keep the delegation the account is already registered with (Cardano only, covers the predefined DReps that have no bech32 form); for Tron, a comma-separated list with the Super Representative address or `custom` per voted representative',
        },
    },
};
