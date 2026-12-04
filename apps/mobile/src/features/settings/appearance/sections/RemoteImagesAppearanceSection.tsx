import { useGT } from "gt-react-native";

import { SettingsRow } from "../../components/SettingsRow";
import { SettingsSection } from "../../components/SettingsSection";
import { SettingsSwitchRow } from "../../components/SettingsSwitchRow";
import { useAppearancePreferences } from "../AppearancePreferencesProvider";

export function RemoteImagesAppearanceSection() {
  const gt = useGT();
  const {
    isReady,
    remoteImagesAutoLoad,
    setRemoteImagesAutoLoad,
    remoteImageAllowedHosts,
    forgetRemoteImageHosts,
  } = useAppearancePreferences();

  return (
    <SettingsSection
      title={gt`Remote images`}
      footer={gt`Images in messages that come from other sites wait until you load them, so those sites don't learn when you read. Tool icons show a generic icon instead of a site's favicon or a provider's logo.`}
    >
      <SettingsSwitchRow
        disabled={!isReady}
        icon="photo"
        label={gt`Load remote images automatically`}
        value={remoteImagesAutoLoad}
        onValueChange={setRemoteImagesAutoLoad}
      />
      {remoteImageAllowedHosts.length > 0 ? (
        <SettingsRow
          disabled={!isReady}
          icon="trash"
          label={gt`Forget sites that always load`}
          value={remoteImageAllowedHosts.join(", ")}
          valuePosition="below"
          onPress={forgetRemoteImageHosts}
        />
      ) : null}
    </SettingsSection>
  );
}
