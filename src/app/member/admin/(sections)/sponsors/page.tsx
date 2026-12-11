import { AdminSectionHeader } from "@/components/admin/admin-section-header";
import { SponsorAdminPanel } from "@/components/admin/sponsors/sponsor-admin-panel";

export default function AdminSponsorsPage() {
  return (
    <>
      <AdminSectionHeader
        title="Sponsors"
        description="Manage the sponsors shown on the public partners page."
      />
      <SponsorAdminPanel />
    </>
  );
}
