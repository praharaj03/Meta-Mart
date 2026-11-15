import { auth, currentUser } from "@clerk/nextjs/server";
import { HttpError } from "./http";
export async function requireUser() {
  const { userId } = await auth();
  if (!userId) throw new HttpError(401, "Please sign in to continue");
  const user = await currentUser();
  const email = user?.emailAddresses.find(
    (item) => item.id === user.primaryEmailAddressId,
  );
  if (!user || !email || email.verification?.status !== "verified")
    throw new HttpError(403, "A verified email address is required");
  return {
    id: userId,
    email: email.emailAddress.toLowerCase(),
    name: user.fullName || "Customer",
    displayName: user.firstName || "Verified customer",
    admin: user.publicMetadata.role === "admin",
  };
}
export async function requireAdmin() {
  const user = await requireUser();
  if (!user.admin) throw new HttpError(403, "Administrator access required");
  return user;
}
export function ownerFilter(user: { id: string; email: string }) {
  return {
    $or: [
      { userId: user.id },
      { userId: { $in: [null, ""] }, userEmail: user.email },
    ],
  };
}
