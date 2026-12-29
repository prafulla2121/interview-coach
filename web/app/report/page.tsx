import type { Metadata } from 'next';
import { ReportView } from '@/components/app/marksheet';

export const metadata: Metadata = { title: 'Statement of marks · Interview Coach' };

export default async function ReportPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string | string[] }>;
}) {
  const { id } = await searchParams;
  return <ReportView id={typeof id === 'string' ? id : undefined} />;
}
