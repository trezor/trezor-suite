import { type ReactNode } from 'react';

import { AccountTypeBadge, selectFullSelectedAccount } from '@suite/account';
import { useDevice } from '@suite/device';
import { LearnMoreButton } from '@suite/external-links';
import { Translation, type TranslationKey } from '@suite/intl';
import { useReceiveDisabled } from '@suite/receive';
import { gotoThunk } from '@suite/router';
import { accountsActions } from '@suite-common/wallet-core';
import { getAccountTypeTech, isWatchOnlyAccount } from '@suite-common/wallet-utils';
import { Button, Card, Column, InfoItem, Paragraph } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import {
    AccountNonce,
    AccountTypeDescription,
    Bip329Labels,
    CoinjoinLogs,
    ContentFlex,
    RescanAccount,
    WalletLayout,
    showXpubThunk,
    useIsContentBelowBreakpoint,
    useSelector,
} from '@trezor/suite';
import { HELP_CENTER_BIP32_URL, HELP_CENTER_XPUB_URL, type Url } from '@trezor/urls';

type DetailsRowProps = {
    title: TranslationKey;
    description: ReactNode;
    children: ReactNode;
    learnMoreUrl?: Url;
};

const DetailsRow = ({ title, description, learnMoreUrl, children }: DetailsRowProps) => {
    const isContentBelowBreakpoint = useIsContentBelowBreakpoint();

    return (
        <ContentFlex gap={isContentBelowBreakpoint ? 16 : 40} justifyContent="space-between">
            <InfoItem
                label={<Translation id={title} />}
                typographyStyle="body-md"
                intent="neutral"
                priority="primary"
                gap={8}
                maxWidth={500}
            >
                <Column gap={12}>
                    <Paragraph typographyStyle="body-sm" intent="neutral" priority="secondary">
                        {description}
                    </Paragraph>
                    {learnMoreUrl && <LearnMoreButton url={learnMoreUrl} />}
                </Column>
            </InfoItem>
            <Column alignItems={isContentBelowBreakpoint ? 'flex-start' : 'flex-end'} gap={8}>
                {children}
            </Column>
        </ContentFlex>
    );
};

export const WalletDetailsPage = () => {
    const { device, isLocked } = useDevice();
    const selectedAccount = useSelector(selectFullSelectedAccount);
    const { isReceiveDisabled, ReceiveDisabledWrapper } = useReceiveDisabled();

    const { dispatch } = useServices(injectDispatch);

    if (
        !device ||
        (selectedAccount.status !== 'loaded' && selectedAccount.status !== 'exception') ||
        selectedAccount.account == null
    ) {
        return <WalletLayout title="TR_ACCOUNT_DETAILS_HEADER" account={selectedAccount} />;
    }

    const { account } = selectedAccount;

    const locked = isLocked(true);
    const disabled = locked || isReceiveDisabled || selectedAccount.status !== 'loaded';

    const accountTypeTech = getAccountTypeTech(account.path);

    const isCoinjoinAccount = account.backendType === 'coinjoin';
    const isWatchOnly = isWatchOnlyAccount(account);

    // xPub is required by networks using UTXO model. Bitcoin, Bitcoin Cash, Litecoin, Dogecoin, Cardano etc.
    const shouldDisplayXpubSection =
        !isWatchOnly && (account.networkType === 'bitcoin' || account.networkType === 'cardano');

    const handleXpubClick = () => dispatch(showXpubThunk());

    const handleRemoveAccountClick = async () => {
        await dispatch(gotoThunk({ routeName: 'suite-index' }));
        dispatch(accountsActions.removeAccount([account]));
    };

    return (
        <WalletLayout title="TR_ACCOUNT_DETAILS_HEADER" account={selectedAccount}>
            <Card data-testid="@wallet/account-details">
                <Column gap={40} hasDivider>
                    <DetailsRow
                        title="TR_ACCOUNT_DETAILS_TYPE_HEADER"
                        description={
                            isWatchOnly ? (
                                <Translation id="TR_ACCOUNT_IMPORTED_ANNOUNCEMENT" />
                            ) : (
                                <AccountTypeDescription
                                    bip43Path={account.path}
                                    accountType={account.accountType}
                                    symbol={account.symbol}
                                    networkType={account.networkType}
                                />
                            )
                        }
                    >
                        <AccountTypeBadge
                            accountType={account.accountType}
                            shouldDisplayNormalType
                            path={account.path}
                            networkType={account.networkType}
                        />
                        {!isWatchOnly && (
                            <Paragraph typographyStyle="body-xs" textWrap="nowrap">
                                (<Translation id={accountTypeTech} />)
                            </Paragraph>
                        )}
                    </DetailsRow>
                    {!isWatchOnly && (
                        <DetailsRow
                            title="TR_ACCOUNT_DETAILS_PATH_HEADER"
                            description={<Translation id="TR_ACCOUNT_DETAILS_PATH_DESC" />}
                            learnMoreUrl={HELP_CENTER_BIP32_URL}
                        >
                            <Paragraph typographyStyle="body-sm">{account.path}</Paragraph>
                        </DetailsRow>
                    )}
                    {!isCoinjoinAccount ? (
                        shouldDisplayXpubSection && (
                            <DetailsRow
                                title="TR_ACCOUNT_DETAILS_XPUB_HEADER"
                                description={<Translation id="TR_ACCOUNT_DETAILS_XPUB" />}
                                learnMoreUrl={HELP_CENTER_XPUB_URL}
                            >
                                <ReceiveDisabledWrapper>
                                    <Button
                                        intent="neutral"
                                        priority="secondary"
                                        data-testid="@wallets/details/show-xpub-button"
                                        onClick={handleXpubClick}
                                        isDisabled={disabled}
                                        isLoading={locked}
                                        minWidth={140}
                                    >
                                        <Translation id="TR_ACCOUNT_DETAILS_XPUB_BUTTON" />
                                    </Button>
                                </ReceiveDisabledWrapper>
                            </DetailsRow>
                        )
                    ) : (
                        <DetailsRow
                            title="TR_COINJOIN_ACCOUNT_RESCAN_TITLE"
                            description={
                                <Translation id="TR_COINJOIN_ACCOUNT_RESCAN_DESCRIPTION" />
                            }
                        >
                            <RescanAccount account={account} />
                        </DetailsRow>
                    )}
                    {account.networkType === 'ethereum' && (
                        <DetailsRow
                            title="TR_ACCOUNT_DETAILS_NONCE_HEADER"
                            description={<Translation id="TR_ACCOUNT_DETAILS_NONCE_DESC" />}
                        >
                            <AccountNonce account={account} />
                        </DetailsRow>
                    )}
                    <Bip329Labels account={account} isLoading={locked} />
                    {isWatchOnly && (
                        <DetailsRow
                            title="TR_REMOVE_WATCH_ONLY_ACCOUNT"
                            description={
                                <Translation id="TR_REMOVE_WATCH_ONLY_ACCOUNT_DESCRIPTION" />
                            }
                        >
                            <Button
                                intent="critical"
                                priority="secondary"
                                data-testid="@wallets/details/remove-watch-only-account-button"
                                onClick={handleRemoveAccountClick}
                                minWidth={140}
                            >
                                <Translation id="TR_REMOVE_WATCH_ONLY_ACCOUNT" />
                            </Button>
                        </DetailsRow>
                    )}
                </Column>
            </Card>

            {isCoinjoinAccount && <CoinjoinLogs />}
        </WalletLayout>
    );
};
