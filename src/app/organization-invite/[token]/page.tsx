import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/admin";
import { OrganizationInviteAccept } from "@/components/organizations/OrganizationInviteAccept";

export default async function OrganizationInvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/organization-invite/${encodeURIComponent(token)}`);
  return <main className="flex min-h-screen items-center justify-center bg-[#f7f7f3] px-4 py-10" dir="rtl"><meta name="referrer" content="no-referrer"/>
    <OrganizationInviteAccept token={token}/>
  </main>;
}
