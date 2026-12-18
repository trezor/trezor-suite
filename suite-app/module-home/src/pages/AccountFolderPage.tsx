import { useTranslation } from '@suite/intl';
import { AccountFolderView, PageHeader, useLayout } from '@trezor/suite';

export const AccountFolderPage = () => {
    const { translationString } = useTranslation();

    useLayout(translationString('TR_ACCOUNT_FOLDER'), <PageHeader />);

    return <AccountFolderView />;
};
