import { Redirect, useLocalSearchParams } from "expo-router";
export default function Detail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Redirect href={{ pathname: "/classes", params: { session: id } }} />;
}
