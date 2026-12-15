import { Translation } from '@suite/intl';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { Column, Spinner } from '@trezor/components';
import { CloudIcon } from '@trezor/icons';

import { EarnException } from '#src/components/earn/yield/common/EarnException';
import { AccountNotLoaded } from '#src/components/wallet/WalletLayout/AccountException/AccountNotLoaded';
import { DiscoveryFailed } from '#src/components/wallet/WalletLayout/AccountException/DiscoveryFailed';
import { useSelector } from '#src/hooks/suite/useSelector';
import { type EarnLayoutFallbackState } from '#src/types/earn/earnLayout';

type EarnLayoutFallbackProps = {
    layoutState: EarnLayoutFallbackState;
};

export const EarnLayoutFallback = ({ layoutState }: EarnLayoutFallbackProps) => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);

    if (layoutState.status === 'loading') {
        return (
            <Column alignItems="center" padding={{ vertical: 80 }}>
                <Spinner size={48} />
            </Column>
        );
    }

    // The account failed as it would on its wallet page, so the page offers the same retry.
    if (layoutState.status === 'account-failed') {
        return layoutState.failure.kind === 'account-not-loaded' ? (
            <AccountNotLoaded account={layoutState.failure.account} deviceKey={selectedDeviceKey} />
        ) : (
            <DiscoveryFailed />
        );
    }

    switch (layoutState.reason) {
        case 'missing-route-params':
            return null;
        case 'missing-account':
            return (
                <EarnException
                    title={<Translation id="TR_ACCOUNT_EXCEPTION_NOT_EXIST" />}
                    icon={CloudIcon}
                />
            );
        case 'missing-vault':
            return <EarnException title={<Translation id="TR_EARN_YIELD_VAULT_NOT_EXIST" />} />;
        case 'missing-product':
            return <EarnException title={<Translation id="TR_EARN_STAKING_PRODUCT_NOT_EXIST" />} />;
        case 'network-mismatch':
            return (
                <EarnException
                    title={<Translation id="TR_EARN_DEFI_YIELD_NETWORK_NOT_SUPPORTED" />}
                />
            );
        case 'token-mismatch':
            return <EarnException title={<Translation id="TR_EARN_YIELD_TOKEN_NOT_EXIST" />} />;
        case 'firmware-not-supported':
            return null;
        case 'yield-opportunities-error':
            return (
                <EarnException
                    title={<Translation id="TR_EARN_DEFI_YIELD_OPPORTUNITIES_ERROR" />}
                />
            );
    }
};
