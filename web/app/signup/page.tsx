import { AuthExperience } from "@/components/AuthCard";

export const metadata = {
  title: "Create account · Clipply",
  description: "Create your Clipply studio account with Google or email.",
};

export default function SignUpPage() {
  return <AuthExperience initialMode="signUp" />;
}
