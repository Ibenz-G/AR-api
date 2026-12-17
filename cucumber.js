module.exports = {
  default: {
    paths: ['features/**/*.feature'],
    requireModule: ['tsx/cjs'],
    require: ['tests/support/**/*.ts', 'tests/steps/**/*.ts'],
    format: ['progress', 'html:reports/cucumber-report.html'],
  },
};
