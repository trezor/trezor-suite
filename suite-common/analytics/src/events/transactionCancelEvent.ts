import { EventType } from '../constants';
import { type EarnParentFlow, earnParentFlowAttribute } from '../earnAttributes';
import type { AttributeDef, EventDef } from '../eventDefinition';

type Attributes = {
    flow?: AttributeDef<'freeze' | 'vote'>;
    txType?: AttributeDef<'trade' | 'stake' | 'yield'>;
    stage?: AttributeDef<'signing' | 'review'>;
    networkSymbol: AttributeDef<string>;
    parentFlow?: AttributeDef<EarnParentFlow>;
};

export const transactionCancelEvent: EventDef<Attributes, EventType.TransactionCancel> = {
    name: EventType.TransactionCancel,
    descriptionTrigger:
        'User intentionally cancels transaction signing or declines the signed transaction review before broadcast. Device, PIN and application cancellations share this event; unrelated signing failures and timeouts do not. Both stages are reported for desktop and mobile Earn',
    changelog: [
        { version: '25.4.0', notes: 'added' },
        {
            version: '26.11.0',
            notes: 'Shared with mobile Earn; added yield and cancellation stage; desktop and mobile Earn approvals and revokes using shared Send are included. Mobile signed-review exits are reported once, excluding background screens, successful navigation, programmatic replacements and in-progress broadcasts. Wrap/unwrap user cancellations no longer also report submit-failed errors; only explicit user cancellations are counted',
        },
    ],

    attributes: {
        stage: {
            changelog: [{ version: '26.11.0', notes: 'added' }],
            description:
                '`signing` for a cancelled Connect signing request, `review` for declining a signed transaction before broadcast. Does not identify device versus application origin',
        },
        flow: {
            changelog: [{ version: '27.1.0', notes: 'Added for Tron freezes and votes' }],
            description:
                'Tron transaction cancelled during signing or review. The txType category stays stake.',
        },
        txType: {
            changelog: [{ version: '25.4.0', notes: 'added' }],
            description:
                'Type of transaction being cancelled: `trade` for trading transactions, `stake` for staking transactions, `yield` for yield transactions including approve, revoke, wrap and unwrap',
        },
        parentFlow: earnParentFlowAttribute,
        networkSymbol: {
            changelog: [{ version: '25.4.0', notes: 'added' }],
            description:
                'The blockchain network symbol of the transaction being cancelled (e.g., `btc`, `eth`)',
        },
    },
};
