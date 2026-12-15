import { type ReactNode, useRef } from 'react';

import { type SelectedAccountState } from '@suite/account';
import { type TranslationKey, useTranslation } from '@suite/intl';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { type Account } from '@suite-common/wallet-types';
import { Column, Skeleton } from '@trezor/components';
import { type PrimitiveType, exhaustive } from '@trezor/type-utils';

import { PageHeader } from '#src/components/suite/layouts/SuiteLayout/PageHeader/PageHeader';
import { useLayout } from '#src/hooks/suite/useLayout';
import { useSelector } from '#src/hooks/suite/useSelector';
import { AccountHeaderProvider } from '#src/support/suite/AccountHeaderProvider';

import { AccountBanners } from './AccountBanners/AccountBanners';
import { AccountException } from './AccountException/AccountException';
import { AccountNavigation } from './AccountNavigation';
import { CoinjoinAccountDiscovery } from './CoinjoinAccountDiscovery/CoinjoinAccountDiscovery';

type WalletPageHeaderProps = {
    balanceSectionRef: React.RefObject<HTMLDivElement | null>;
    account?: Account;
    isSubpage?: boolean;
};

const WalletPageHeader = ({ balanceSectionRef, account, isSubpage }: WalletPageHeaderProps) => (
    <AccountHeaderProvider balanceSectionRef={balanceSectionRef}>
        <PageHeader />
        {!isSubpage && <AccountNavigation account={account} />}
    </AccountHeaderProvider>
);

type WalletBodyProps = {
    account: SelectedAccountState;
    deviceKey: DeviceKey | undefined;
    children?: ReactNode;
};

const WalletBody = ({ account, deviceKey, children }: WalletBodyProps) => {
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
            return (
                children ?? (
                    <AccountException loader={loader} network={network} deviceKey={deviceKey} />
                )
            );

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
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const l10nTitle = translationString(title, titleValues);
    const balanceSectionRef = useRef<HTMLDivElement>(null);

    useLayout(
        l10nTitle,
        <WalletPageHeader
            balanceSectionRef={balanceSectionRef}
            account={account.account}
            isSubpage={isSubpage}
        />,
    );

    return (
        <AccountHeaderProvider balanceSectionRef={balanceSectionRef}>
            <Column gap={40}>
                <AccountBanners account={account.account} deviceKey={selectedDeviceKey} />
                <WalletBody account={account} deviceKey={selectedDeviceKey}>
                    {children}
                </WalletBody>
            </Column>
        </AccountHeaderProvider>
    );
};
