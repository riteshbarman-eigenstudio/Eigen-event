import { PageHeader } from "@/components/layout/page-header";
import { SettingsForm } from "@/components/sections/event-settings/settings-form";
import { ThumbnailCard } from "@/components/sections/event-settings/thumbnail-card";

export function EventSettingsPage() {
  return (
    <>
      <PageHeader title="Event settings" description="Details, image and visibility." />
      <ThumbnailCard />
      <SettingsForm />
    </>
  );
}