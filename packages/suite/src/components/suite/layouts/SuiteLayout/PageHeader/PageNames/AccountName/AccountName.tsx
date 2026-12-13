import { useEffect, useState } from 'react';

import { selectRouteName } from '@suite/router';
import { type Account } from '@suite-common/wallet-types';

import { HEADER_HEIGHT } from '#src/constants/suite/layout';
import { useSelector } from '#src/hooks/suite/useSelector';
import { useOptionalAccountHeaderContext } from '#src/support/suite/AccountHeaderProvider';

import { AccountDetails } from './AccountDetails';

interface AccountNameProps {
    selectedAccount: Account;
    isAddressShown?: boolean;
}

export const AccountName = ({ selectedAccount, isAddressShown }: AccountNameProps) => {
    const [isScrolled, setIsScrolled] = useState(false);
    const routeName = useSelector(selectRouteName);
    const accountHeaderContext = useOptionalAccountHeaderContext();
    const balanceSectionElement = accountHeaderContext?.balanceSectionElement ?? null;
    const isOverviewRoute = routeName === 'wallet-index';

    useEffect(() => {
        if (!isOverviewRoute) {
            setIsScrolled(true);

            return;
        }

        if (!balanceSectionElement) {
            setIsScrolled(false);

            return;
        }

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry) {
                    setIsScrolled(!entry.isIntersecting);
                }
            },
            {
                root: null,
                threshold: 0,
                rootMargin: `-${HEADER_HEIGHT} 0px 0px 0px`,
            },
        );

        observer.observe(balanceSectionElement);

        return () => observer.disconnect();
    }, [balanceSectionElement, isOverviewRoute]);

    return (
        <AccountDetails
            key={selectedAccount.key}
            selectedAccount={selectedAccount}
            isBalanceShown={isScrolled}
            isAddressShown={isAddressShown}
        />
    );
};
