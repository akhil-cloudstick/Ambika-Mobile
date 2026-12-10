// Metro config — no new dependency, this is Expo's standard extension
// point (https://docs.expo.dev/guides/customizing-metro/).
//
// On Windows, Metro's fallback file watcher (used when Watchman isn't
// installed) can crash with ENOENT if it tries to watch a transient
// `.debugger-shell-*` folder that @expo/cli's bundled @react-native
// debugger-frontend tooling downloads/extracts into its own
// node_modules on first run (observed at
// node_modules/@expo/cli/node_modules/@react-native/.debugger-shell-*).
// That tooling isn't part of the app bundle, so excluding it from the
// watcher's blockList avoids the crash without needing Watchman or any
// other dependency.
const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

config.resolver.blockList = [
  /node_modules[\/\\]@expo[\/\\]cli[\/\\]node_modules[\/\\]@react-native[\/\\]\.debugger-shell.*/,
];

// The tab view's scene wrapper is swapped for our own — see
// src/common/components/layout/TabSceneFallback.tsx for why (SDK 58 hid the page being swiped
// in, so it showed blank with no spinner). Only the bottom-tabs import is redirected.
const TAB_VIEWS_DIR = /expo-router[\/\\]build[\/\\]react-navigation[\/\\]bottom-tabs[\/\\]views$/;
const TAB_SCENE_FALLBACK = path.resolve(__dirname, "src/common/components/layout/TabSceneFallback.tsx");
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === "./ScreenFallback" && TAB_VIEWS_DIR.test(path.dirname(context.originModulePath))) {
    return { type: "sourceFile", filePath: TAB_SCENE_FALLBACK };
  }
  return context.resolveRequest(context, moduleName, platform);
};

// Dev server only (`expo start`; never `expo export` / EAS builds): build the Android and iOS bundles on this PC as
// soon as Metro is up. A cold build (after --clear) takes ~100 s, longer than the Expo tunnel waits, so a phone
// scanning the QR would get "gateway timeout". Pre-built, the phone gets the bundle in seconds over the tunnel.
// Android only (iOS too with EXPO_PREWARM_IOS=1, so an unused iPhone build never slows the Android phone down).
// Turn off with EXPO_NO_PREWARM=1.
function prewarmBundles(port) {
  const base = `http://localhost:${port}`;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  (async () => {
    for (let i = 0; i < 120; i++) {
      try {
        const res = await fetch(`${base}/status`);
        if ((await res.text()).includes("running")) break;
      } catch {}
      await sleep(1000);
    }
    for (const platform of process.env.EXPO_PREWARM_IOS ? ["android", "ios"] : ["android"]) {
      try {
        const res = await fetch(`${base}/`, { headers: { "expo-platform": platform, accept: "application/expo+json,application/json" } });
        const url = (await res.json())?.launchAsset?.url;
        if (!url) continue;
        console.log(`› Pre-building the ${platform} bundle so the tunnel doesn't time out...`);
        const started = Date.now();
        const bundle = await fetch(url.replace(/^https?:\/\/[^/]+/, base));
        await bundle.arrayBuffer();
        console.log(`› ${platform} bundle ready (${Math.round((Date.now() - started) / 1000)} s) — open the app on the phone now`);
      } catch (e) {
        console.log(`› Pre-build of the ${platform} bundle skipped: ${e.message}`);
      }
    }
  })();
}

if (!process.env.EXPO_NO_PREWARM && !process.env.CI) {
  const previousEnhance = config.server.enhanceMiddleware;
  let started = false;
  config.server.enhanceMiddleware = (middleware, server) => {
    if (!started) {
      started = true;
      const port = server?._config?.server?.port || 8081;
      prewarmBundles(port);
    }
    return previousEnhance ? previousEnhance(middleware, server) : middleware;
  };
}

// Same tunnel link every time: with EXPO_TUNNEL_SUBDOMAIN=<name> in .env.local, `expo start --tunnel` opens
// exp://<name>.boltexpo.dev instead of a new random link, on whatever port Metro got (Expo's own fixed-name
// mode only allows port 8081). Dev server only; unset the variable to get Expo's normal random link back.
function useFixedTunnelName() {
  const name = (process.env.EXPO_TUNNEL_SUBDOMAIN || "").trim();
  if (!name || ["0", "1", "true", "false"].includes(name)) return;
  try {
    const expoDir = path.dirname(require.resolve("expo/package.json"));
    const cliDir = path.dirname(require.resolve("@expo/cli/package.json", { paths: [expoDir] }));
    const { AsyncWsTunnel } = require(path.join(cliDir, "build/src/start/server/AsyncWsTunnel.js"));
    AsyncWsTunnel.prototype.getTunnelOptionsAsync = async function () {
      return { session: name, targetUrl: `http://localhost:${this.port}` };
    };
  } catch (e) {
    console.log(`› Fixed tunnel link not applied: ${e.message}`);
  }
}
if (!process.env.CI) useFixedTunnelName();

module.exports = config;
