import { auth } from "@clerk/nextjs/server";
export const metadata = {
  title: "Your orders",
  robots: { index: false, follow: false },
};
export default async function OrdersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await auth.protect();
  return children;
}
