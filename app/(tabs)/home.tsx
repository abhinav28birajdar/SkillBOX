import { useWorkspace } from "@/components/platform/Workspace";
import { Catalog } from "@/components/platform/Catalog";
export default function Screen() {
  const mode = useWorkspace()?.coach ? "Teaching" : "Home";
  return <Catalog key={mode} mode={mode} />;
}
