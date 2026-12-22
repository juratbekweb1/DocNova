import { signOut } from "next-auth/react";

/**
 * Signs out and opens the page. NextAuth's own redirect turns "/login" and "/" into
 * "/?auth=success", the address that greets people who have just signed in.
 */
export async function signOutTo(path: "/" | "/login") {
  await signOut({ redirect: false });
  window.location.assign(path);
}
