import { StudioHome } from "@/components/StudioHome";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Studio · Clipply",
  description: "Your Clipply studio workspace.",
};

export default function AppHomePage() {
  return <StudioHome />;
}
