/** The address links in messages point to: the real site, or the local one in development. */
export const appUrl = () => {
  const configured = process.env.NEXT_PUBLIC_APP_URL || "";
  return configured.includes("localhost") ? configured : "https://www.docnova.uz";
};
