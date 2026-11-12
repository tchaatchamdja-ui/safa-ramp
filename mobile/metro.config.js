// Configuration Metro : prise en charge du module WebAssembly d'expo-sqlite pour l'aperçu web
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('wasm');
// SQLite web exige SharedArrayBuffer, donc l'isolation cross-origin (aperçu web en développement)
config.server.enhanceMiddleware = (middleware) => (req, res, next) => {
  res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  middleware(req, res, next);
};

module.exports = config;
