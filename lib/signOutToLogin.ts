import { signOut } from "next-auth/react";

/**
 * Sign out and land on this app's login page.
 *
 * NextAuth builds its own redirect from NEXTAUTH_URL, so a wrong value there
 * (for example the API's URL) sends people to the wrong site. Clearing the
 * session without a redirect and navigating ourselves keeps them on this app.
 */
export async function signOutToLogin(path: string = "/login") {
  try {
    await signOut({ redirect: false });
  } finally {
    window.location.assign(path);
  }
}
