import { Translation } from '@suite/intl';
import { getNetwork } from '@suite-common/wallet-config';
import { type FailedAccount } from '@suite-common/wallet-types';

const isFirmwareUpgradeRequired = ({ symbol, error }: FailedAccount) =>
    getNetwork(symbol).networkType === 'ethereum' && error === 'Forbidden key path';

const getAccountLoadError = (account: FailedAccount) => {
    if (account.error === 'All backends are down') {
        return <Translation id="TR_CONNECTION_LOST" />;
    }

    if (isFirmwareUpgradeRequired(account)) {
        return <Translation id="TR_UPGRADE_FIRMWARE_TO_DISCOVER_ACCOUNT_ERROR" />;
    }

    return account.error;
};

type ErrorLine = {
    account: FailedAccount;
    hasSingleAccountType: boolean;
};

type FailedAccountsErrorsProps = {
    accounts: FailedAccount[];
};

/** Why the accounts failed, once per network and cause, as the cause tells the user what to fix. */
export const FailedAccountsErrors = ({ accounts }: FailedAccountsErrorsProps) => {
    const linesByKey = new Map<string, ErrorLine>();

    accounts.forEach(account => {
        const key = `${account.symbol}:${account.error}`;
        const line = linesByKey.get(key);

        linesByKey.set(key, {
            account: line?.account ?? account,
            hasSingleAccountType:
                line === undefined ||
                (line.hasSingleAccountType && line.account.accountType === account.accountType),
        });
    });

    return (
        <>
            {[...linesByKey.entries()].map(([key, { account, hasSingleAccountType }]) => (
                <div key={key}>
                    {getNetwork(account.symbol).name}
                    {hasSingleAccountType &&
                        account.accountType !== 'normal' &&
                        ` ${account.accountType}`}
                    : {getAccountLoadError(account)}
                </div>
            ))}
        </>
    );
};
