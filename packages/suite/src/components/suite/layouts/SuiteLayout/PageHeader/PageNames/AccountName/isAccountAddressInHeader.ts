type IsAccountAddressInHeaderParams = {
    routeName: string | undefined;
    isAssetFirstHome: boolean;
    isAccountFailed: boolean;
};

export const isAccountAddressInHeader = ({
    routeName,
    isAssetFirstHome,
    isAccountFailed,
}: IsAccountAddressInHeaderParams): boolean =>
    isAssetFirstHome && routeName === 'wallet-index' && !isAccountFailed;
