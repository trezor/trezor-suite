import type { EarnAnalyticsStep, EarnModalAction } from '@suite-common/suite-types';

import { EventType } from '../constants';
import { type EarnDeviceStatus, deviceStatusAttribute } from '../earnAttributes';
import type { AttributeDef, EventDef } from '../eventDefinition';

export type StakingStakeStep = Extract<
    EarnAnalyticsStep,
    | 'staking-dashboard'
    | 'staking-position'
    | 'stake-in-a-nutshell-modal'
    | 'funds-maintained-modal'
    | 'insufficient-balance-screen'
    | 'stake-form-modal'
    | 'entry-period-stake-modal'
>;

type Attributes = {
    action: AttributeDef<EarnModalAction>;
    deviceStatus?: AttributeDef<EarnDeviceStatus>;
    step: AttributeDef<StakingStakeStep>;
    networkSymbol?: AttributeDef<string>;
    currency?: AttributeDef<'crypto' | 'fiat'>;
    resource?: AttributeDef<'bandwidth' | 'energy'>;
};

export const stakingStakeEvent: EventDef<Attributes, EventType.StakingStake> = {
    name: EventType.StakingStake,
    descriptionTrigger:
        'User navigates through the staking flow, with tracking at each step of the process',
    changelog: [
        { version: '25.4.0', notes: 'added' },
        { version: '26.11.0', notes: 'Shared event definition for mobile and desktop.' },
        {
            version: '27.1.0',
            notes: 'Mobile distinguishes leaving the insufficient balance screen from cancelling a stake form.',
        },
    ],

    attributes: {
        deviceStatus: deviceStatusAttribute,
        action: {
            changelog: [
                { version: '25.4.0', notes: 'added' },
                {
                    version: '26.3.0',
                    notes: 'action values changed to `continue` | `cancel` | `close`',
                },
            ],
            description:
                'User action in the staking flow: `continue` to proceed, `cancel` to abort, `close` to exit the modal',
        },
        step: {
            changelog: [
                { version: '25.4.0', notes: 'added' },
                { version: '27.1.0', notes: 'added `staking-position` value (desktop)' },
                { version: '27.1.0', notes: 'added `insufficient-balance-screen` value (mobile)' },
            ],
            description:
                'Current step in the staking flow: `staking-dashboard` (the Earn dashboard), `staking-position` (the staking position page), `stake-in-a-nutshell-modal`, `funds-maintained-modal`, `insufficient-balance-screen` (mobile, the form is unavailable), `stake-form-modal`, or `entry-period-stake-modal`',
        },
        networkSymbol: {
            changelog: [{ version: '25.4.0', notes: 'added' }],
            description: 'The blockchain network symbol for staking (e.g., `eth`, `ada`, `sol`)',
        },
        currency: {
            changelog: [{ version: '25.4.0', notes: 'added' }],
            description:
                'The display currency format: `crypto` for cryptocurrency amounts, `fiat` for fiat currency conversion',
        },
        resource: {
            changelog: [{ version: '26.7.0', notes: 'added' }],
            description:
                'The Tron resource the frozen balance provides: `bandwidth` or `energy`; only sent for Tron',
        },
    },
};
