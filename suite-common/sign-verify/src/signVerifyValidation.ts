import { String, minLength } from '@evolu/common';

export const RequiredString = minLength(1)(String);
