import AuthForm from "@/components/auth/AuthForm";
import AuthShell from "@/components/auth/AuthShell";
import { getRequestAuthRedirect } from "@/lib/auth-redirect-server";

export const metadata = {
  title: "Create an account",
  robots: { index: false, follow: false },
};

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect_url?: string; continue?: string }>;
}) {
  const query = await searchParams;
  return (
    <AuthShell>
      <AuthForm
        mode="sign-up"
        redirectUrl={await getRequestAuthRedirect(query.redirect_url)}
        resume={query.continue === "true"}
      />
    </AuthShell>
  );
}
