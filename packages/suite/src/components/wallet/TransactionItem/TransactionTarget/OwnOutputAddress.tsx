import { Address, selectAddressLabelsForAccount } from '@suite/address';
import { type AccountKey } from '@suite-common/wallet-types';
import { type StaticSessionId } from '@trezor/connect';
import type { WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { type ArrayElement } from '@trezor/type-utils';

import { useSelector } from '#src/hooks/suite/useSelector';

type OwnOutputAddressProps = {
    target: ArrayElement<WalletAccountTransaction['targets']>;
    accountKey: AccountKey;
    deviceStaticId: StaticSessionId;
    hasOutputLabel: boolean;
};

/**
 * The full address of an output to the account itself, for the line under its label. A label alone
 * does not say which of the account's addresses got the funds. Nothing is shown when the row has no
 * label, because the address is then the label.
 */
export const OwnOutputAddress = ({
    target,
    accountKey,
    deviceStaticId,
    hasOutputLabel,
}: OwnOutputAddressProps) => {
    const addressLabels = useSelector(state =>
        selectAddressLabelsForAccount(state, {
            addresses: target.addresses ?? [],
            accountKey,
            deviceStaticId,
        }),
    );

    const labelledAddresses = (target.addresses ?? []).filter(
        address => hasOutputLabel || !!addressLabels[address],
    );

    if (labelledAddresses.length === 0) return null;

    return (
        <span data-testid="@wallet/transaction/own-output-address">
            {labelledAddresses.map(address => (
                <Address key={address} value={address} typographyStyle="body-sm" />
            ))}
        </span>
    );
};
