import { createMessageSystemMiddleware } from '@suite-common/message-system';

import { selectMessageSystemValidationParams } from '#src/selectors/suite/selectMessageSystemValidationParams';

const messageSystemMiddleware = createMessageSystemMiddleware({
    selectOptions: selectMessageSystemValidationParams,
});

export default messageSystemMiddleware;
