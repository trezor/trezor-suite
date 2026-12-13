import { type ReactNode, useState } from 'react';

import { type SelectedAccountState } from '@suite/account';
import { type TranslationKey, useTranslation } from '@suite/intl';
import { type Account } from '@suite-common/wallet-types';
import { Column, Skeleton } from '@trezor/components';
import { type PrimitiveType, exhaustive } from '@trezor/type-utils';

import { PageHeader } from '#src/components/suite/layouts/SuiteLayout/PageHeader/PageHeader';
import { useLayout } from '#src/hooks/suite/useLayout';
import { AccountHeaderProvider } from '#src/support/suite/AccountHeaderProvider';

import { AccountBanners } from './AccountBanners/AccountBanners';
import { AccountException } from './AccountException/AccountException';
import { AccountNavigation } from './AccountNavigation';
import { CoinjoinAccountDiscovery } from './CoinjoinAccountDiscovery/CoinjoinAccountDiscovery';

type WalletPageHeaderProps = {
    balanceSectionElement: HTMLElement | null;
    setBalanceSectionElement: (element: HTMLElement | null) => void;
    account?: Account;
    isSubpage?: boolean;
};

const WalletPageHeader = ({
    balanceSectionElement,
    setBalanceSectionElement,
    account,
    isSubpage,
}: WalletPageHeaderProps) => (
    <AccountHeaderProvider
        balanceSectionElement={balanceSectionElement}
        setBalanceSectionElement={setBalanceSectionElement}
    >
        <PageHeader />
        {!isSubpage && <AccountNavigation account={account} />}
    </AccountHeaderProvider>
);

type WalletBodyProps = {
    account: SelectedAccountState;
    children?: ReactNode;
};

const WalletBody = ({ account, children }: WalletBodyProps) => {
    const { status, account: selectedAccount, loader, network } = account;

    switch (status) {
        case 'loading': {
            if (selectedAccount?.accountType === 'coinjoin') {
                return <CoinjoinAccountDiscovery />;
            }

            return (
                <Skeleton
                    width="100%"
                    height={300}
                    borderRadius={12}
                    animate={loader === 'account-loading'}
                />
            );
        }

        case 'exception':
            return children ?? <AccountException loader={loader} network={network} />;

        case 'loaded':
        case 'none':
            return children;

        default:
            return exhaustive(status);
    }
};

type WalletLayoutProps = {
    title: TranslationKey;
    titleValues?: Record<string, PrimitiveType>;
    account: SelectedAccountState;
    isSubpage?: boolean;
    children?: ReactNode;
};

export const WalletLayout = ({
    title,
    titleValues,
    account,
    isSubpage,
    children,
}: WalletLayoutProps) => {
    const { translationString } = useTranslation();
    const l10nTitle = translationString(title, titleValues);
    const [balanceSectionElement, setBalanceSectionElement] = useState<HTMLElement | null>(null);

    useLayout(
        l10nTitle,
        <WalletPageHeader
            balanceSectionElement={balanceSectionElement}
            setBalanceSectionElement={setBalanceSectionElement}
            account={account.account}
            isSubpage={isSubpage}
        />,
    );

    return (
        <AccountHeaderProvider
            balanceSectionElement={balanceSectionElement}
            setBalanceSectionElement={setBalanceSectionElement}
        >
            <Column gap={40}>
                <AccountBanners account={account.account} />
                <WalletBody account={account}>{children}</WalletBody>
            </Column>
        </AccountHeaderProvider>
    );
};
