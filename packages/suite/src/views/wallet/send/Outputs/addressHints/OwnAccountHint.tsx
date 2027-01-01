import { AccountLabeling } from '@suite/account';
import { BottomText } from '@trezor/components';
import { TokenIcon } from '@trezor/product-components';

import { useRecipient } from './useRecipient';

type OwnAccountHintProps = {
    outputId: number;
};

export const OwnAccountHint = ({ outputId }: OwnAccountHintProps) => {
    const { account, hasError, ownAccount } = useRecipient(outputId);

    if (hasError || !ownAccount) {
        return null;
    }

    return (
        <BottomText
            iconComponent={<TokenIcon networkSymbol={account.symbol} size={16} />}
            data-testid="@send/address/own-account"
        >
            <AccountLabeling
                account={ownAccount}
                accountTypeBadgeSize="small"
                showAccountTypeBadge
            />
        </BottomText>
    );
};
