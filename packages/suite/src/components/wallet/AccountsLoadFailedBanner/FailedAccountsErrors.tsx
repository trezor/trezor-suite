import { Translation } from '@suite/intl';
import { type NetworkType, getNetwork } from '@suite-common/wallet-config';
import { type FailedAccount } from '@suite-common/wallet-types';

const getAccountLoadError = (error: string, networkType: NetworkType) => {
    if (error === 'All backends are down') {
        return <Translation id="TR_CONNECTION_LOST" />;
    }

    if (networkType === 'ethereum' && error === 'Forbidden key path') {
        return <Translation id="TR_UPGRADE_FIRMWARE_TO_DISCOVER_ACCOUNT_ERROR" />;
    }

    return error;
};

type FailedAccountsErrorsProps = {
    accounts: FailedAccount[];
};

/** Why the accounts failed, once per network and account type, as the cause tells the user what to fix. */
export const FailedAccountsErrors = ({ accounts }: FailedAccountsErrorsProps) => {
    const listedKeys = new Set<string>();
    const uniqueAccounts = accounts.filter(({ symbol, accountType }) => {
        const key = `${symbol}:${accountType}`;
        if (listedKeys.has(key)) return false;
        listedKeys.add(key);

        return true;
    });

    return uniqueAccounts.map(({ symbol, accountType, error }) => {
        const network = getNetwork(symbol);

        return (
            <div key={`${symbol}:${accountType}`}>
                {network.name}
                {accountType !== 'normal' && ` ${accountType}`}:{' '}
                {getAccountLoadError(error, network.networkType)}
            </div>
        );
    });
};
