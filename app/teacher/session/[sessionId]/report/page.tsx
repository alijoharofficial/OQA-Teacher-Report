import type { Metadata } from 'next';
import { ReportPage } from '@/components/report/ReportPage';
import { getSessionReport } from '@/lib/data/getSessionReport';

export const metadata: Metadata = { title: 'Lesson report · Teacher portal' };

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ sessionId: string }>;
  searchParams: Promise<{ scenario?: string | string[] }>;
}) {
  const { sessionId } = await params;
  const { scenario } = await searchParams;
  const data = await getSessionReport(sessionId, { scenario: Array.isArray(scenario) ? scenario[0] : scenario });
  // key: a new scenario starts from a fresh report state.
  return <ReportPage key={`${data.scenario}-${sessionId}`} data={data} />;
}
