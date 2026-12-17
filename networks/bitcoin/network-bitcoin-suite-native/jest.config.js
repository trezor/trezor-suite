const baseConfig = require('../../../jest.config.native');

// The native base config resolves its paths from a package two levels below the repository root;
// this one is three levels below.
const fromThreeLevels = path => path.replace(/<rootDir>\/?\.\.\/\.\.\//, '<rootDir>/../../../');

module.exports = {
    ...baseConfig,
    moduleNameMapper: Object.fromEntries(
        Object.entries(baseConfig.moduleNameMapper).map(([pattern, path]) => [
            pattern,
            Array.isArray(path) ? path.map(fromThreeLevels) : fromThreeLevels(path),
        ]),
    ),
    setupFiles: baseConfig.setupFiles.map(fromThreeLevels),
};
