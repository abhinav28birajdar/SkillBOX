export function MapFrame({ uri }: { uri: string }) {
  return (
    <iframe
      title="Training locations"
      src={uri}
      loading="lazy"
      sandbox="allow-scripts allow-same-origin"
      referrerPolicy="strict-origin-when-cross-origin"
      style={{ width: "100%", height: 300, border: 0, borderRadius: 22 }}
    />
  );
}
