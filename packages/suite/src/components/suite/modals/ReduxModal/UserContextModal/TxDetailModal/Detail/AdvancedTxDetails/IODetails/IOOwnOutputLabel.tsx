import { selectAddressLabelsForAccount } from '@suite/address';
import { createSimpleTargetId } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { Text } from '@trezor/components';
import { type StaticSessionId } from '@trezor/connect';

import { useSelector } from '#src/hooks/suite/useSelector';
import { useOutputLabel } from '#src/hooks/wallet/useOutputLabel';

type IOOwnOutputLabelProps = {
    accountKey: AccountKey;
    txid: string;
    deviceStaticSessionId: StaticSessionId;
    outputIndex: number;
    addresses: string[];
};

/**
 * What the user named an output to their own account: the label of the output, or else the label
 * its address got in Receive. The address itself stays visible under it.
 */
export const IOOwnOutputLabel = ({
    accountKey,
    txid,
    deviceStaticSessionId,
    outputIndex,
    addresses,
}: IOOwnOutputLabelProps) => {
    const outputLabel = useOutputLabel({
        accountKey,
        txid,
        deviceStaticSessionId,
        targetId: createSimpleTargetId({ n: outputIndex }),
    });
    const addressLabels = useSelector(state =>
        selectAddressLabelsForAccount(state, {
            addresses,
            accountKey,
            deviceStaticId: deviceStaticSessionId,
        }),
    );

    const label = outputLabel ?? addresses.map(address => addressLabels[address]).find(Boolean);

    if (!label) return null;

    return (
        <Text typographyStyle="body-sm-strong" data-testid="@tx-detail/own-output-label">
            {label}
        </Text>
    );
};
