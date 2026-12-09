import { type ReactNode } from 'react';

import { TokenMetadataProvider, type TokenMetadataSource } from '@suite-common/token';

import {
    type TradingInfoCatalog,
    useTradingInfoCatalogQuery,
} from '../queries/catalogs/useTradingInfoCatalogQuery';
import { getTradingTokenMetadataSources } from '../utils/infoUtils';

type TradingTokenMetadataProviderProps = {
    children: ReactNode;
};

const EMPTY_TOKEN_METADATA_SOURCES: TokenMetadataSource[] = [];

const getTokenMetadataSources = (infoCatalog: TradingInfoCatalog) =>
    getTradingTokenMetadataSources(infoCatalog.coins);

/** Provides the trading catalog once, so a token the user does not hold has a name and symbol. */
export const TradingTokenMetadataProvider = ({ children }: TradingTokenMetadataProviderProps) => {
    const { data: sources = EMPTY_TOKEN_METADATA_SOURCES } = useTradingInfoCatalogQuery({
        select: getTokenMetadataSources,
    });

    return <TokenMetadataProvider sources={sources}>{children}</TokenMetadataProvider>;
};
