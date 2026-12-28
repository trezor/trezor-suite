import { Translation } from '@suite/intl';
import { getNetwork } from '@suite-common/wallet-config';
import { Banner } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

type EarlierAccountNoticeProps = {
    networkSymbol: NetworkSymbol;
    /** The account the network has to be used in first. */
    accountName: string;
    /** Names the notice, so the button it explains can point to it. */
    id?: string;
};

/**
 * Says why a network cannot be added to this account yet: on this network an earlier account has
 * to be used first, and which one.
 */
export const EarlierAccountNotice = ({
    networkSymbol,
    accountName,
    id,
}: EarlierAccountNoticeProps) => (
    <div id={id} role="alert">
        <Banner
            intent="warning"
            description={
                <Translation
                    id="TR_NS_EARLIER_ACCOUNT_FIRST"
                    values={{ network: getNetwork(networkSymbol).name, account: accountName }}
                />
            }
            data-testid="@north-star/earlier-account-first"
        />
    </div>
);
