import { useTranslation } from '@suite/intl';
import { ManageAccountsView, PageHeader, useLayout } from '@trezor/suite';

export const ManageAccountsPage = () => {
    const { translationString } = useTranslation();

    useLayout(translationString('TR_MANAGE_ACCOUNTS'), <PageHeader />);

    return <ManageAccountsView />;
};
