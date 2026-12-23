const path = require('path');

require('ts-node').register({
    transpileOnly: true,
    project: path.join(__dirname, 'tsconfig.json'),
});

const { analyticsEventNameRule } = require('./analytics-event-name/rule');
const { analyticsEventStatusRule } = require('./analytics-event-status/rule');
const { enforceE2eTestStreamRule } = require('./enforce-e2e-test-stream/rule');
const { enforceDiFactoryContractsRule } = require('./named-contracts/di/rule');
const { enforceThunkContractsRule } = require('./named-contracts/thunks/rule');
const { enforceNamedParameterTypesRule } = require('./named-parameter-types/rule');
const { noOverrideDsComponentRule } = require('./no-override-ds-component/rule');
const { noPackageDeepImportsRule } = require('./no-package-deep-imports/rule');
const { noSelectorOnlyHooksRule } = require('./no-selector-only-hooks/rule');
const { noSuiteImportsInSuiteCommonRule } = require('./no-suite-imports-in-suite-common/rule');
const { noUnlimitedDisableRule } = require('./no-unlimited-disable/rule');
const { noUnusedIntersectionMembersRule } = require('./no-unused-intersection-members/rule');
const { restrictSecretPassphraseUsageRule } = require('./restrict-secret-passphrase-usage/rule');
const { enforceThunkNamesRule } = require('./thunk-names/rule');

module.exports = {
    'analytics-event-name': analyticsEventNameRule,
    'analytics-event-status': analyticsEventStatusRule,
    'enforce-di-factory-contracts': enforceDiFactoryContractsRule,
    'enforce-e2e-test-stream': enforceE2eTestStreamRule,
    'enforce-named-parameter-types': enforceNamedParameterTypesRule,
    'enforce-thunk-contracts': enforceThunkContractsRule,
    'enforce-thunk-names': enforceThunkNamesRule,
    'no-override-ds-component': noOverrideDsComponentRule,
    'no-package-deep-imports': noPackageDeepImportsRule,
    'no-selector-only-hooks': noSelectorOnlyHooksRule,
    'no-suite-imports-in-suite-common': noSuiteImportsInSuiteCommonRule,
    'no-unlimited-disable': noUnlimitedDisableRule,
    'no-unused-intersection-members': noUnusedIntersectionMembersRule,
    'restrict-secret-passphrase-usage': restrictSecretPassphraseUsageRule,
};
