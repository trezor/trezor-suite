import { Translation } from '@suite/intl';
import { getNetwork } from '@suite-common/wallet-config';
import { type FailedAccount } from '@suite-common/wallet-types';

const isFirmwareUpgradeRequired = ({ symbol, error }: FailedAccount) =>
    getNetwork(symbol).networkType === 'ethereum' && error === 'Forbidden key path';

/** Whether no failure is about the connection, so advice to check it would mislead. */
export const hasOnlyFirmwareErrors = (accounts: FailedAccount[]) =>
    accounts.length > 0 && accounts.every(isFirmwareUpgradeRequired);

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
    /** The most lines to show; the rest is summed up in a last line. */
    limit?: number;
};

/** Why the accounts failed, once per network and cause, as the cause tells the user what to fix. */
export const FailedAccountsErrors = ({ accounts, limit }: FailedAccountsErrorsProps) => {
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

    const lines = [...linesByKey.entries()];
    const shownLines = limit === undefined ? lines : lines.slice(0, limit);
    const hiddenLineCount = lines.length - shownLines.length;

    return (
        <>
            {shownLines.map(([key, { account, hasSingleAccountType }]) => (
                <div key={key}>
                    {getNetwork(account.symbol).name}
                    {hasSingleAccountType &&
                        account.accountType !== 'normal' &&
                        ` ${account.accountType}`}
                    : {getAccountLoadError(account)}
                </div>
            ))}
            {hiddenLineCount > 0 && (
                <div>
                    <Translation
                        id="TR_ACCOUNTS_LOAD_FAILED_MORE_NETWORKS"
                        values={{ count: hiddenLineCount }}
                    />
                </div>
            )}
        </>
    );
};
