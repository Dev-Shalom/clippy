import { AuthExperience } from "@/components/AuthCard";

export const metadata = {
  title: "Sign in · Clipply",
  description: "Sign in to your Clipply studio with Google or email.",
};

export default function LoginPage() {
  return <AuthExperience initialMode="signIn" />;
}
