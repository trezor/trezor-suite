import { hasProp } from './typedObject';

/**
 * Returns the text of a caught value: the `message` of an `Error` or of a plain object that has a
 * text one (such as a serialized error), otherwise the value converted by `String()`. An empty
 * message stays empty.
 */
export const getErrorMessage = (error: unknown): string =>
    hasProp(error, 'message') && typeof error.message === 'string' ? error.message : String(error);
