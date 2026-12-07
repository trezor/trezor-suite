import type { AttributeDef, EventDef } from '@suite-common/analytics';
import { type TokenAddress, type TokenSymbol } from '@suite-common/tokens';
import type { NetworkSymbol } from '@trezor/network-module-types';

import { EventType } from '../constants';

type SendFlowLocation = 'dashboard';

type Attributes = {
    location: AttributeDef<SendFlowLocation>;
    assetSymbol?: AttributeDef<NetworkSymbol>;
    tokenSymbol?: AttributeDef<TokenSymbol>;
    tokenContract?: AttributeDef<TokenAddress>;
};

export const sendFlowEnteredEvent: EventDef<Attributes, EventType.SendFlowEntered> = {
    name: EventType.SendFlowEntered,
    descriptionTrigger: 'User enters the cryptocurrency send transaction flow',
    changelog: [{ version: '25.5.1', notes: 'added' }],
    attributes: {
        location: {
            changelog: [
                { version: '25.5.1', notes: 'added' },
                { version: '27.1.1', notes: 'removed `accountDetail` value' },
            ],
            description: 'Where the send flow was initiated: `dashboard` from the main dashboard',
        },
        assetSymbol: {
            changelog: [
                { version: '25.5.1', notes: 'added' },
                { version: '26.8.1', notes: 'made optional for dashboard entry' },
            ],
            description:
                'The blockchain network symbol for which the transaction is being sent (e.g., `btc`, `eth`, `ada`); omitted when entering from the dashboard before selecting an account',
        },
        tokenSymbol: {
            changelog: [{ version: '25.5.1', notes: 'added' }],
            description:
                'The symbol of the token being sent (only for token transfers, not native assets)',
        },
        tokenContract: {
            changelog: [{ version: '25.5.1', notes: 'added' }],
            description:
                'Contract address of the token being sent (only for token transfers, e.g., "0xdac17f958d2ee523a2206206994597c13d831ec7")',
        },
    },
};
