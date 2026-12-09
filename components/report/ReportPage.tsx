'use client';

import { MotionConfig, motion } from 'framer-motion';
import { useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { ToastProvider, useToast } from '@/components/ui/Toast';
import type { SessionReportPayload } from '@/lib/data/getSessionReport';
import type { ComponentId } from '@/lib/report';
import type { SignalRowData } from '@/lib/report/signals';
import { Celebration } from './Celebration';
import { useServerNow } from './DeadlineChip';
import { DisputeModal } from './DisputeModal';
import { InstructionsDrawer } from './InstructionsDrawer';
import { RaiseConcernModal } from './RaiseConcernModal';
import { MobileActionBar, ReportHeader, type HeaderActions } from './ReportHeader';
import { ReportProvider, useReport } from './ReportContext';
import { ReportTabs } from './ReportTabs';
import { ScenarioSwitcher } from './ScenarioSwitcher';
import { ScoreHero } from './ScoreHero';
import { ScoringRulesModal, type RulesTab } from './ScoringRulesModal';
import { SubmitConfirmModal } from './SubmitConfirmModal';

type ModalState =
  | { type: 'rules'; tab: RulesTab; focus?: ComponentId }
  | { type: 'instructions' }
  | { type: 'concern' }
  | { type: 'submit' }
  | null;

const stagger = { show: { transition: { staggerChildren: 0.06 } } };
const rise = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] as const } } };

function ReportScreen({ serverNow, scenario }: { serverNow: string; scenario: SessionReportPayload['scenario'] }) {
  const { state, dispatch, missing, changes, readOnly } = useReport();
  const toast = useToast();
  const now = useServerNow(serverNow);
  const [modal, setModal] = useState<ModalState>(null);
  const [dispute, setDispute] = useState<SignalRowData | null>(null);
  const close = () => setModal(null);

  const actions: HeaderActions = {
    onInstructions: () => setModal({ type: 'instructions' }),
    onRules: () => setModal({ type: 'rules', tab: 'today' }),
    onConcern: () => setModal({ type: 'concern' }),
    onSubmit: () => {
      const first = missing[0];
      if (first) {
        dispatch({ type: 'attention', field: first.field });
        toast(first.message, 'warning');
        return;
      }
      setModal({ type: 'submit' });
    },
  };

  return (
    <>
      <ReportHeader now={now} actions={actions} />

      <motion.main
        className="mx-auto grid max-w-6xl grid-cols-1 gap-5 px-4 pb-32 pt-5 sm:pb-16 sm:pt-6"
        variants={stagger}
        initial="hidden"
        animate="show"
      >
        {readOnly ? (
          <motion.div
            variants={rise}
            role="status"
            className="flex items-start gap-3 rounded-card border border-success/20 bg-success-soft px-4 py-3.5 text-sm text-success"
          >
            <Icon name="checkCircle" size={20} className="mt-px shrink-0" />
            <span>
              <span className="font-semibold">Sent.</span> You can&apos;t edit it while the Admin Team is checking it.
            </span>
          </motion.div>
        ) : null}

        <motion.div variants={rise}>
          <ScoreHero onExplain={(focus) => setModal({ type: 'rules', tab: 'today', focus })} />
        </motion.div>

        <motion.div variants={rise}>
          <ReportTabs onDispute={setDispute} />
        </motion.div>
      </motion.main>

      <MobileActionBar actions={actions} />

      <ScoringRulesModal
        open={modal?.type === 'rules'}
        onClose={close}
        initialTab={modal?.type === 'rules' ? modal.tab : 'today'}
        focus={modal?.type === 'rules' ? modal.focus : undefined}
      />
      <InstructionsDrawer open={modal?.type === 'instructions'} onClose={close} />
      <RaiseConcernModal
        open={modal?.type === 'concern'}
        onClose={close}
        onSubmit={(c) => {
          dispatch({ type: 'concern', concern: { ...c, id: `c${Date.now()}` } });
          close();
          toast('Concern sent to the Admin Team');
        }}
      />
      <SubmitConfirmModal
        open={modal?.type === 'submit'}
        onClose={close}
        onConfirm={() => {
          dispatch({ type: 'submit', status: changes.forReview === 0 ? 'submitted' : 'under_review' });
          close();
          toast('Report sent');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
      <DisputeModal
        row={dispute}
        onClose={() => setDispute(null)}
        onSubmit={(d) => {
          if (dispute) dispatch({ type: 'dispute', signal: dispute.id, dispute: d });
          setDispute(null);
          toast('Dispute sent. A monitor will check it.');
        }}
      />
      <Celebration play={state.justSubmitted} />
      <ScenarioSwitcher value={scenario} />
    </>
  );
}

export function ReportPage({ data }: { data: SessionReportPayload }) {
  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <ReportProvider session={data.session} saved={data.saved}>
          <ReportScreen serverNow={data.serverNow} scenario={data.scenario} />
        </ReportProvider>
      </ToastProvider>
    </MotionConfig>
  );
}
