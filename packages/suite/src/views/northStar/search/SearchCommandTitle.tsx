import { Translation } from '@suite/intl';
import { exhaustive } from '@trezor/type-utils';

import { type SearchCommand } from './searchCommandTypes';

type SearchCommandTitleProps = {
    command: SearchCommand;
};

// "50 USDC" when the command names an amount, "USDC" when it does not.
const getAssetText = (amount: string | undefined, symbol: string) =>
    amount === undefined ? symbol : `${amount} ${symbol}`;

/** A command in words, so the user sees what will start before choosing it. */
export const SearchCommandTitle = ({ command }: SearchCommandTitleProps) => {
    switch (command.type) {
        case 'move': {
            const asset = getAssetText(command.amount, command.asset.symbol);

            return command.toAccount === undefined ? (
                <Translation id="TR_NS_CMD_MOVE" values={{ asset }} />
            ) : (
                <Translation
                    id="TR_NS_CMD_MOVE_TO"
                    values={{ asset, account: command.toAccount.name }}
                />
            );
        }
        case 'send':
            return (
                <Translation
                    id="TR_NS_CMD_SEND"
                    values={{ asset: getAssetText(command.amount, command.asset.symbol) }}
                />
            );
        case 'receive': {
            if (command.asset === undefined) {
                return (
                    <Translation
                        id="TR_NS_CMD_RECEIVE_IN_ACCOUNT"
                        values={{ account: command.account?.name }}
                    />
                );
            }

            return command.account === undefined ? (
                <Translation id="TR_NS_CMD_RECEIVE" values={{ asset: command.asset.symbol }} />
            ) : (
                <Translation
                    id="TR_NS_CMD_RECEIVE_IN"
                    values={{ asset: command.asset.symbol, account: command.account.name }}
                />
            );
        }
        case 'send-to-address':
            // The address stays in the search field only: it is never repeated or shortened here.
            return (
                <Translation
                    id="TR_NS_CMD_SEND_TO_ADDRESS"
                    values={{ network: command.networkName }}
                />
            );
        default:
            return exhaustive(command);
    }
};
