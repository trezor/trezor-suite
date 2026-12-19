import { useDevice } from '@suite/device';
import { Translation } from '@suite/intl';
import { openModal } from '@suite/modal';
import { type Account } from '@suite-common/wallet-types';
import { Banner, Button, Column } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { WarningIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

type CardanoLegacyAccountDetailsProps = {
    account: Account;
};

export const CardanoLegacyAccountDetails = ({ account }: CardanoLegacyAccountDetailsProps) => {
    const { dispatch } = useServices(injectDispatch);
    const { device } = useDevice();

    const handleCreateDefaultAccount = () => {
        if (!device) return;

        dispatch(openModal({ type: 'add-account', device, symbol: account.symbol }));
    };

    return (
        <Column gap={12} alignItems="flex-start">
            <Banner
                intent="critical"
                icon={WarningIcon}
                data-testid="@wallet/account-details/cardano-legacy"
                description={<Translation id="TR_CARDANO_LEGACY_ACCOUNT_DETAILS_NOTE" />}
            />
            <Button
                intent="critical"
                size="small"
                onClick={handleCreateDefaultAccount}
                isDisabled={!device?.connected}
                data-testid="@wallet/account-details/cardano-legacy/create-default-account"
            >
                <Translation id="TR_CARDANO_LEGACY_CREATE_DEFAULT_ACCOUNT" />
            </Button>
        </Column>
    );
};
