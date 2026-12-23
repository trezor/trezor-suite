import { AccountTypeBadge } from '@suite/account';
import { Translation } from '@suite/intl';
import { gotoThunk } from '@suite/router';
import { type Account } from '@suite-common/wallet-types';
import { Button, Column, Row } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { AccountNonce } from '#src/views/wallet/details/AccountNonce';

import { CopyButton } from './CopyButton';
import { DetailsRow } from './DetailsRow';

type NetworkAccountDetailsProps = {
    account: Account;
};

/** Type, derivation path and public key or nonce of one network account. */
export const NetworkAccountDetails = ({ account }: NetworkAccountDetailsProps) => {
    const { dispatch } = useServices(injectDispatch);

    // Networks with many addresses share a public key; the others have a single address.
    const hasPublicKey = account.networkType === 'bitcoin' || account.networkType === 'cardano';

    // The public key is shown by Suite's own flow, which checks it on the device. That flow
    // works on the account its page is about, so the button leads there.
    const showPublicKey = () =>
        dispatch(
            gotoThunk({
                routeName: 'wallet-details',
                params: {
                    symbol: account.symbol,
                    accountIndex: account.index,
                    accountType: account.accountType,
                },
            }),
        );

    return (
        <Column gap={12} alignItems="stretch" data-testid="@north-star/network-details/account">
            <DetailsRow label={<Translation id="TR_NS_ACCOUNT_TYPE" />}>
                <AccountTypeBadge
                    accountType={account.accountType}
                    shouldDisplayNormalType
                    path={account.path}
                    networkType={account.networkType}
                />
            </DetailsRow>
            <DetailsRow label={<Translation id="TR_NS_DERIVATION_PATH" />}>
                <Row gap={4} justifyContent="flex-end">
                    {account.path}
                    <CopyButton
                        value={account.path}
                        data-testid="@north-star/network-details/copy-path"
                    />
                </Row>
            </DetailsRow>
            {hasPublicKey && (
                <DetailsRow label={<Translation id="TR_NS_PUBLIC_KEY" />}>
                    <Button
                        size="small"
                        intent="neutral"
                        priority="secondary"
                        onClick={showPublicKey}
                        data-testid="@north-star/network-details/show-public-key"
                    >
                        <Translation id="TR_NS_SHOW_PUBLIC_KEY" />
                    </Button>
                </DetailsRow>
            )}
            {account.networkType === 'ethereum' && (
                <DetailsRow label={<Translation id="TR_NS_NONCE" />}>
                    <AccountNonce account={account} />
                </DetailsRow>
            )}
        </Column>
    );
};
