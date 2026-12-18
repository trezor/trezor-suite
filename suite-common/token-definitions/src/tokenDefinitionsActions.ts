import { createAction } from '@reduxjs/toolkit';

import { type NetworkSymbol } from '@trezor/network-module-types';

import { type DefinitionType, type TokenManagementAction } from './tokenDefinitionsTypes';

export const TOKEN_DEFINITIONS_PREFIX = '@common/token-definitions';

const setTokenStatus = createAction(
    `${TOKEN_DEFINITIONS_PREFIX}/setTokenStatus`,
    (payload: {
        symbol: NetworkSymbol;
        type: DefinitionType;
        status: TokenManagementAction;
        contractAddress: string;
    }) => ({
        payload,
    }),
);

export const tokenDefinitionsActions = {
    setTokenStatus,
};
