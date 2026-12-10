import type { Metadata } from "next";
import { ProfilePage } from "@/features/auth/profile-page";

export const metadata: Metadata = {
  title: "Profil",
  robots: { index: false, follow: false },
};

export default function ProfileRoute() {
  return <ProfilePage />;
}
