import { SectionClient } from "./SectionClient";

export default async function SectionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <SectionClient sectionId={id} />;
}
