import {
    NorthStarHistory,
    PageHeader,
    WalletTransactionList,
    selectIsNorthStarEnabled,
    useLayout,
    useSelector,
} from '@trezor/suite';

export const HistoryPage = () => {
    const isNorthStarEnabled = useSelector(selectIsNorthStarEnabled);

    // The North Star top bar stands in for the page header.
    useLayout('History', isNorthStarEnabled ? undefined : <PageHeader />);

    return isNorthStarEnabled ? <NorthStarHistory /> : <WalletTransactionList />;
};
