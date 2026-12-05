import * as NodeFS from "node:fs";
import * as NodeOS from "node:os";
import * as NodePath from "node:path";
import { AndroidConfig, compileModsAsync, XML } from "expo/config-plugins";
import { afterEach, describe, expect, it } from "vite-plus/test";

import withAndroidNoDatatransportUpload from "./withAndroidNoDatatransportUpload.cjs";

const DISCOVERY_SERVICE =
  "com.google.android.datatransport.runtime.backends.TransportBackendDiscovery";

const MANIFEST = `<manifest xmlns:android="http://schemas.android.com/apk/res/android">
  <uses-permission android:name="android.permission.INTERNET"/>
  <application android:name=".MainApplication">
    <activity android:name=".MainActivity" android:exported="true"/>
    <service android:name=".SomeOtherService" android:exported="false"/>
  </application>
</manifest>`;

const projectRoots: string[] = [];

afterEach(() => {
  for (const root of projectRoots.splice(0)) NodeFS.rmSync(root, { recursive: true, force: true });
});

async function prebuildManifest(contents: string) {
  const projectRoot = NodeFS.mkdtempSync(NodePath.join(NodeOS.tmpdir(), "no-datatransport-"));
  projectRoots.push(projectRoot);
  const manifestPath = NodePath.join(projectRoot, "android/app/src/main/AndroidManifest.xml");
  NodeFS.mkdirSync(NodePath.dirname(manifestPath), { recursive: true });
  NodeFS.writeFileSync(manifestPath, contents);
  await compileModsAsync(
    withAndroidNoDatatransportUpload({ name: "V3 Studio", slug: "v3studio" }),
    {
      projectRoot,
      platforms: ["android"],
    },
  );
  return NodeFS.readFileSync(manifestPath, "utf8");
}

async function parse(contents: string) {
  return (await XML.parseXMLAsync(contents)) as AndroidConfig.Manifest.AndroidManifest;
}

describe("withAndroidNoDatatransportUpload", () => {
  it("removes datatransport's backend discovery service from the merged manifest", async () => {
    const manifest = await parse(await prebuildManifest(MANIFEST));
    const services = manifest.manifest.application?.[0]?.service ?? [];

    expect(manifest.manifest.$["xmlns:tools"]).toBe("http://schemas.android.com/tools");
    expect(services.map((service) => service.$)).toEqual([
      { "android:name": ".SomeOtherService", "android:exported": "false" },
      { "android:name": DISCOVERY_SERVICE, "tools:node": "remove" },
    ]);
  });

  it("replaces a declaration of the service already there, and stays stable on repeated prebuild", async () => {
    const declared = MANIFEST.replace(
      "</application>",
      `  <service android:name="${DISCOVERY_SERVICE}" android:exported="false"/>\n  </application>`,
    );
    const once = await prebuildManifest(declared);
    const services = (await parse(once)).manifest.application?.[0]?.service ?? [];

    expect(services.filter((service) => service.$["android:name"] === DISCOVERY_SERVICE)).toEqual([
      { $: { "android:name": DISCOVERY_SERVICE, "tools:node": "remove" } },
    ]);
    expect(await prebuildManifest(once)).toEqual(once);
  });
});
