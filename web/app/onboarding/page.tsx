import { OnboardingFlow } from "@/components/OnboardingFlow";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Set up your studio · Clipply",
  description: "Choose your channel niche, pacing, visual style, and voice.",
};

export default function OnboardingPage() {
  return <OnboardingFlow />;
}
