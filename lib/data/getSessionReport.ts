import {
  buildScenario,
  isMonthPresetId,
  isScenarioId,
  type MockScenario,
  type MonthPresetId,
  type ScenarioId,
} from './mockSessions';

export interface SessionReportPayload extends MockScenario {
  scenario: ScenarioId;
  month: MonthPresetId;
  /**
   * The server's "now". The client counts down from here, so mock deadlines
   * line up with the mock class times. With the real API this is just Date.now().
   */
  serverNow: string;
}

/**
 * Single data-access point for the report page. Swap the body for a real
 * API call (e.g. GET /api/teacher/sessions/:id/report) later; the page only
 * depends on this return shape.
 */
export async function getSessionReport(
  sessionId: string,
  opts: { scenario?: string; month?: string } = {},
): Promise<SessionReportPayload> {
  const scenario: ScenarioId = isScenarioId(opts.scenario) ? opts.scenario : 'held';
  const realNow = new Date();
  const month: MonthPresetId = isMonthPresetId(opts.month) ? opts.month : 'safe';
  const mock = buildScenario(scenario, realNow, month);
  // Pretend "now" is minutesLeft before the deadline.
  const now = new Date(new Date(mock.session.deadlineAt).getTime() - mock.minutesLeft * 60_000);
  return {
    ...mock,
    session: { ...mock.session, id: sessionId || mock.session.id },
    scenario,
    month,
    serverNow: now.toISOString(),
  };
}
