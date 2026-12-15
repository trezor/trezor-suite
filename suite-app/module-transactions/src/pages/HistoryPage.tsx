import { PageHeader, WalletTransactionList, useLayout } from '@trezor/suite';

export const HistoryPage = () => {
    useLayout('History', <PageHeader />);

    return <WalletTransactionList />;
};
