import { Translation } from '@suite/intl';
import { BottomText } from '@trezor/components';

import { useRecipient } from './useRecipient';

const DATA_TEST_ID = '@send/address/named-address';

type NamedAddressHintProps = {
    outputId: number;
};

export const NamedAddressHint = ({ outputId }: NamedAddressHintProps) => {
    const { hasError, namedAddress, ownAccount } = useRecipient(outputId);
    const { mode, isResolving, resolvedAddress, reverseResolvedName } = namedAddress;

    if (hasError) {
        return null;
    }

    // Reverse resolution runs for every hex address typed; it is a bonus lookup, so it must not
    // announce itself the way a name the user typed does.
    if (mode === 'forward' && isResolving) {
        return (
            <BottomText data-testid={DATA_TEST_ID}>
                <Translation id="TR_ENS_RESOLVING" />
            </BottomText>
        );
    }

    // The own-account label already tells the user whose address they are sending to, so the
    // resolved address or primary name would only repeat it.
    if (ownAccount) {
        return null;
    }

    if (resolvedAddress) {
        return (
            <BottomText data-testid={DATA_TEST_ID}>
                <Translation id="TR_ENS_WALLET_ADDRESS" values={{ address: resolvedAddress }} />
            </BottomText>
        );
    }

    if (reverseResolvedName) {
        return (
            <BottomText data-testid={DATA_TEST_ID}>
                <Translation id="TR_ENS_PRIMARY_NAME" values={{ name: reverseResolvedName }} />
            </BottomText>
        );
    }

    return null;
};
