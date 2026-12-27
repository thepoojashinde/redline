import { BrandHeader } from "@/components/BrandHeader";
import { RedlineWorkspace } from "@/components/RedlineWorkspace";

export default function Home() {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <BrandHeader />
      <RedlineWorkspace />
    </div>
  );
}
