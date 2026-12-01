type IsAccountAddressInHeaderParams = {
    routeName: string | undefined;
    isAssetFirstHome: boolean;
};

export const isAccountAddressInHeader = ({
    routeName,
    isAssetFirstHome,
}: IsAccountAddressInHeaderParams): boolean => isAssetFirstHome && routeName === 'wallet-index';
