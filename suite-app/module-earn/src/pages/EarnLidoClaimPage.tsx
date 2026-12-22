import {
    AccountNotExists,
    LidoClaim,
    LidoFlowLayout,
    LidoPageHeader,
    useLayout,
    useLidoRouteAccount,
} from '@trezor/suite';

export const EarnLidoClaimPage = () => {
    const account = useLidoRouteAccount();

    useLayout('Earn', <LidoPageHeader account={account} />);

    if (!account) {
        return <AccountNotExists />;
    }

    return (
        <LidoFlowLayout>
            <LidoClaim key={account.key} account={account} />
        </LidoFlowLayout>
    );
};
