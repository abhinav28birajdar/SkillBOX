import { WebView } from "react-native-webview";
import { View } from "react-native";
import { Label, Skeleton } from "./ui";
export function MapFrame({ uri }: { uri: string }) {
  return (
    <View style={{ height: 300, borderRadius: 22, overflow: "hidden" }}>
      <WebView
        key={uri}
        source={{ uri }}
        startInLoadingState
        renderLoading={() => <Skeleton />}
        incognito
        mixedContentMode="never"
        allowFileAccess={false}
        geolocationEnabled={false}
        originWhitelist={["*"]}
        onShouldStartLoadWithRequest={(r) =>
          r.url === uri || r.url === "about:blank"
        }
        renderError={() => (
          <Label>Map unavailable. Try opening it in your browser.</Label>
        )}
      />
    </View>
  );
}
