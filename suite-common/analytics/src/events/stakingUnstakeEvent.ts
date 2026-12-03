import type { EarnAnalyticsStep, EarnModalAction } from '@suite-common/suite-types';

import { EventType } from '../constants';
import { type EarnDeviceStatus, deviceStatusAttribute } from '../earnAttributes';
import type { AttributeDef, EventDef } from '../eventDefinition';

export type StakingUnstakeStep = Extract<
    EarnAnalyticsStep,
    'staking-dashboard' | 'staking-position' | 'unstake-form-modal' | 'withdraw-form-modal'
>;

type Attributes = {
    action: AttributeDef<EarnModalAction>;
    deviceStatus?: AttributeDef<EarnDeviceStatus>;
    step: AttributeDef<StakingUnstakeStep>;
    networkSymbol?: AttributeDef<string>;
    currency?: AttributeDef<'crypto' | 'fiat'>;
    resource?: AttributeDef<'bandwidth' | 'energy'>;
};

export const stakingUnstakeEvent: EventDef<Attributes, EventType.StakingUnstake> = {
    name: EventType.StakingUnstake,
    descriptionTrigger:
        'User navigates through the unstaking flow, with tracking at each step of the process',
    changelog: [
        { version: '25.4.0', notes: 'added' },
        { version: '26.11.0', notes: 'Shared event definition for mobile and desktop.' },
        {
            version: '27.1.0',
            notes: 'desktop reports the Tron withdrawal of an unfrozen balance under this event too, from the staking position page with step `staking-position`, as the Tron withdraw form already did with `withdraw-form-modal`',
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
                'The action taken by the user: `continue` to proceed with unstaking, `cancel` to abort the process, `close` to dismiss the modal',
        },
        step: {
            changelog: [
                { version: '25.4.0', notes: 'added' },
                {
                    version: '26.7.0',
                    notes: 'added `withdraw-form-modal` value for the Tron withdraw-expired-unstake form',
                },
                { version: '27.1.0', notes: 'added `staking-position` value (desktop)' },
            ],
            description:
                'The current step in the unstaking flow: `staking-dashboard` when initiated from the Earn dashboard, `staking-position` when initiated from the staking position page (on Tron both also for the withdrawal of an unfrozen balance, which the Tron withdraw form continues under `withdraw-form-modal`), `unstake-form-modal` when in the unstaking form, `withdraw-form-modal` when in the Tron withdraw form',
        },
        networkSymbol: {
            changelog: [{ version: '25.4.0', notes: 'added' }],
            description: 'The blockchain network symbol where unstaking is occurring (e.g., `eth`)',
        },
        currency: {
            changelog: [{ version: '25.4.0', notes: 'added' }],
            description:
                'The currency type used for amount display: `crypto` for cryptocurrency amounts, `fiat` for fiat currency amounts',
        },
        resource: {
            changelog: [{ version: '26.7.0', notes: 'added' }],
            description:
                'The Tron resource the unfrozen balance was providing: `bandwidth` or `energy`; only sent for Tron',
        },
    },
};
