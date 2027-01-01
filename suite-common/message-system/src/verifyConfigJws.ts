import { verifyConfigJws as verify } from '@suite-common/message-system-core';
import { verifyJws } from '@suite-common/suite-utils';

export const verifyConfigJws = (value: string) => verify(value, verifyJws);
