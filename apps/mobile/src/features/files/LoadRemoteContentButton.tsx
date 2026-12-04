import { useGT } from "gt-react-native";
import { View } from "react-native";

import { ControlPill } from "../../components/ui/ControlPill";
import type { useHtmlRemoteContent } from "./useHtmlRemoteContent";

/** Reloads a served HTML page so it may load remote scripts, styles, fonts and images. */
export function LoadRemoteContentButton(props: {
  readonly remote: ReturnType<typeof useHtmlRemoteContent>;
}) {
  const gt = useGT();
  if (!props.remote.available) return null;
  return (
    <View pointerEvents="box-none" className="absolute inset-x-0 bottom-6 items-center">
      <ControlPill
        variant="pill"
        icon="globe"
        label={gt`Load remote content`}
        accessibilityLabel={gt`Load remote content. The sites that serve it will see your IP address.`}
        disabled={props.remote.loading}
        onPress={props.remote.load}
      />
    </View>
  );
}
