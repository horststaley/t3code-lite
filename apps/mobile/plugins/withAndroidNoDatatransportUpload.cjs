const { withAndroidManifest } = require("expo/config-plugins");

// ML Kit sends Google its usage log through Firebase datatransport, which finds its upload backends
// in this service's meta-data. With the service gone, datatransport drops each event unsent.
const BACKEND_DISCOVERY_SERVICE =
  "com.google.android.datatransport.runtime.backends.TransportBackendDiscovery";

module.exports = function withAndroidNoDatatransportUpload(config) {
  return withAndroidManifest(config, (nextConfig) => {
    const manifest = nextConfig.modResults.manifest;
    const application = manifest.application?.[0];

    if (application == null) {
      throw new Error(
        "AndroidManifest.xml is missing the application element that datatransport's service is removed from.",
      );
    }

    manifest.$["xmlns:tools"] = "http://schemas.android.com/tools";
    application.service = [
      ...(application.service ?? []).filter(
        (service) => service.$?.["android:name"] !== BACKEND_DISCOVERY_SERVICE,
      ),
      { $: { "android:name": BACKEND_DISCOVERY_SERVICE, "tools:node": "remove" } },
    ];

    return nextConfig;
  });
};
