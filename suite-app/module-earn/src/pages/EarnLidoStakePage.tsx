import {
    AccountNotExists,
    LidoFlowLayout,
    LidoPageHeader,
    LidoStake,
    useLayout,
    useLidoRouteAccount,
} from '@trezor/suite';

export const EarnLidoStakePage = () => {
    const account = useLidoRouteAccount();

    useLayout('Earn', <LidoPageHeader account={account} />);

    if (!account) {
        return <AccountNotExists />;
    }

    return (
        <LidoFlowLayout>
            <LidoStake key={account.key} account={account} />
        </LidoFlowLayout>
    );
};
