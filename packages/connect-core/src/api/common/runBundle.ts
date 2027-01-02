import { UI_EVENTS, createUiEventMessage } from '@trezor/connect-common';

import type { MethodContext } from '../../core/AbstractMethod';

type RunBundleParams<Item, DeviceResponse, Result> = {
    /** Exactly one item unless the caller asked for a bundle, see `bundlify`. */
    items: Item[];
    hasBundle?: boolean;
    sendCoreMessage: MethodContext['sendCoreMessage'];
    /** Asks the device about one item. A bundle sends the response along with its progress. */
    call: (item: Item) => Promise<DeviceResponse>;
    toResult: (response: DeviceResponse, item: Item) => Result;
};

/** Calls the device for one item after another. Returns a list only for a bundle. */
export const runBundle = async <Item, DeviceResponse, Result>({
    items,
    hasBundle,
    sendCoreMessage,
    call,
    toResult,
}: RunBundleParams<Item, DeviceResponse, Result>): Promise<Result | Result[]> => {
    const results: Result[] = [];

    for (const [index, item] of items.entries()) {
        const response = await call(item);
        const result = toResult(response, item);
        if (!hasBundle) return result;

        results.push(result);
        sendCoreMessage(
            createUiEventMessage(UI_EVENTS.BUNDLE_PROGRESS, {
                total: items.length,
                progress: index,
                response,
            }),
        );
    }

    return results;
};
