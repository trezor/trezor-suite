import { type RouteParams, type RouterAppWithParams } from '@suite/router';
import { type Account } from '@suite-common/wallet-types';

type IsAccountSelectedParams = {
    account: Pick<Account, 'symbol' | 'accountType' | 'index'>;
    routerApp: RouterAppWithParams['app'];
    params: RouteParams | undefined;
};

// The sidebar selects the account a wallet page shows. An earn page names an account in its route
// too, but the sidebar highlights Earn for it instead of the account.
export const isAccountSelected = ({ account, routerApp, params }: IsAccountSelectedParams) =>
    routerApp === 'wallet' &&
    account.symbol === params?.symbol &&
    account.accountType === params.accountType &&
    account.index === params.accountIndex;
