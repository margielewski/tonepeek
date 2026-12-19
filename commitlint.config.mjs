export default {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "header-max-length": [2, "always", 50],
    "type-enum": [2, "always", ["feat", "fix", "refactor", "chore"]],
  },
};
