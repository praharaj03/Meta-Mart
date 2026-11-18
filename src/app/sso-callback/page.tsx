import AuthShell from "@/components/auth/AuthShell";
import SSOCallback from "@/components/auth/SSOCallback";
import { getRequestAuthRedirect } from "@/lib/auth-redirect-server";

export const metadata = {
  title: "Finishing sign-in",
  robots: { index: false, follow: false },
};

export default async function SSOCallbackPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect_url?: string }>;
}) {
  const query = await searchParams;
  return (
    <AuthShell>
      <SSOCallback
        redirectUrl={await getRequestAuthRedirect(query.redirect_url)}
      />
    </AuthShell>
  );
}
