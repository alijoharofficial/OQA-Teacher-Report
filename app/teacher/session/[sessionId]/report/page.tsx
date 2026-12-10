import type { Metadata } from 'next';
import { ReportPage } from '@/components/report/ReportPage';
import { getSessionReport } from '@/lib/data/getSessionReport';

export const metadata: Metadata = { title: 'Lesson report · Teacher portal' };

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ sessionId: string }>;
  searchParams: Promise<{ scenario?: string | string[]; month?: string | string[] }>;
}) {
  const { sessionId } = await params;
  const { scenario, month } = await searchParams;
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const data = await getSessionReport(sessionId, { scenario: first(scenario), month: first(month) });
  // key: a new scenario starts from a fresh report state.
  return <ReportPage key={`${data.scenario}-${data.month}-${sessionId}`} data={data} />;
}
