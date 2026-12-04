import type { CoreCallMessage } from '@trezor/connect-common';
import { connectPopupMethods } from '@trezor/connect-common/src/callableMethods';
import { TypedError } from '@trezor/connect-common/src/constants/errors';
import { MODULES } from '@trezor/connect-common/src/constants/network';
import { isArrayMember } from '@trezor/utils';

import * as Methods from '../api';
import type { AbstractMethod } from './AbstractMethod';

const getMethodModule = (method: string) => MODULES.find(module => method.startsWith(module));

export const getMethod = async (message: CoreCallMessage): Promise<AbstractMethod<any>> => {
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
    const methods = methodModule
        ? await import(
              /* webpackChunkName: "coins/[request]" */ /* @vite-ignore */ `../api/${methodModule}/api/index.ts`
          )
        : Methods;
    const MethodConstructor = methods[method];

    if (MethodConstructor) {
        return new MethodConstructor(message);
    }

    throw TypedError('Method_InvalidParameter', `Method ${method} not found`);
};
