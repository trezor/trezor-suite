import { type Result, err, ok } from '@trezor/type-utils';
import { getErrorMessage } from '@trezor/utils';

import { type ParseJsonlError } from './parseJsonlTypes';

export const parseJsonLine = (
    line: string,
    lineNumber: number,
): Result<unknown, Extract<ParseJsonlError, { type: 'JsonlInvalidJson' }>> => {
    try {
        return ok(JSON.parse(line) as unknown);
    } catch (error) {
        return err({
            type: 'JsonlInvalidJson',
            lineNumber,
            message: getErrorMessage(error),
        });
    }
};
