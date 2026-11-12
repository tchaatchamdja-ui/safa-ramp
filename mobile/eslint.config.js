// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  { ignores: ['dist/*', 'dist-check/*'] },
  // Règle propre au HTML : sans objet pour les <Text> React Native (apostrophes françaises)
  { rules: { 'react/no-unescaped-entities': 'off' } }
]);
