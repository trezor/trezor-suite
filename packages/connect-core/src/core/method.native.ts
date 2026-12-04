import type { CoreCallMessage } from '@trezor/connect-common';
import { connectPopupMethods } from '@trezor/connect-common/src/callableMethods';
import { TypedError } from '@trezor/connect-common/src/constants/errors';
import type { ModuleName } from '@trezor/connect-common/src/constants/network';
import { MODULES } from '@trezor/connect-common/src/constants/network';
import { isArrayMember } from '@trezor/utils';

import * as Methods from '../api';

const moduleMethods = {
    cardano: require('../api/cardano/api'),
    ethereum: require('../api/ethereum/api'),
    monero: require('../api/monero/api'),
    ripple: require('../api/ripple/api'),
    solana: require('../api/solana/api'),
    stellar: require('../api/stellar/api'),
    tron: require('../api/tron/api'),
} as const satisfies Record<ModuleName, any>;

const getMethodModule = (method: string) => MODULES.find(module => method.startsWith(module));

// eslint-disable-next-line require-await
export const getMethod = async (message: CoreCallMessage) => {
    // A caller can send any name, not only one of a Connect core method.
    const { method }: { method: unknown } = message.payload;
    if (typeof method !== 'string') {
        throw TypedError('Method_InvalidParameter', 'Message method is not set');
    }

    // Served by Trezor Suite itself, see TrezorConnectPopupMethods.
    if (isArrayMember(method, connectPopupMethods)) {
        throw TypedError('Method_NotAllowed', `${method} is available only through Trezor Suite`);
    }

    const methodModule = getMethodModule(method);
    const methods = methodModule ? moduleMethods[methodModule] : Methods;
    const MethodConstructor = methods[method];

    if (MethodConstructor) {
        return new MethodConstructor(message);
    }

    throw TypedError('Method_InvalidParameter', `Method ${method} not found`);
};
