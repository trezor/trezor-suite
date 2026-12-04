import {
    String,
    type TypeError,
    array,
    brand,
    err,
    object,
    ok,
    optional,
    undefinedOr,
    union,
} from '@evolu/common';

import { HttpsUrl } from '@suite-common/schemas/src/general/url';

export const SANDBOX_OPTIONS = ['allow-forms', 'allow-scripts'];

export type IframeSandboxError = TypeError<'IframeSandbox'>;

const IframeSandbox = brand(
    'IframeSandbox',
    array(String),
    values =>
        values.every(value => SANDBOX_OPTIONS.includes(value))
            ? ok()
            : err<IframeSandboxError>({ type: 'IframeSandbox' }),
    () => 'The sandbox has an unsupported option.',
);

export const IframeProps = object({
    src: HttpsUrl,
    sandbox: optional(undefinedOr(IframeSandbox)),
    referrerPolicy: optional(undefinedOr(union('no-referrer', 'strict-origin'))),
});

export type UnknownIframeProps = typeof IframeProps.Input;
