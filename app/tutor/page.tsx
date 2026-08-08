'use client';

import React, { useState, useEffect } from 'react';
import { CsvUploader } from '@/components/CsvUploader';
import { ManualQuestionForm } from '@/components/ManualQuestionForm';
import { TutorDashboard } from '@/components/TutorDashboard';
import { QuestionData, SessionState } from '@/components/TuteeView';
import { StudentResponse } from '@/components/TutorScoreboard';
import { supabase } from '@/lib/supabase';

export default function TutorPage() {
  const [sessionCode, setSessionCode] = useState('CALC-101');
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [questions, setQuestions] = useState<QuestionData[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [sessionState, setSessionState] = useState<SessionState>('accepting_answers');
  const [lockedCount, setLockedCount] = useState(0);
  const [responses, setResponses] = useState<StudentResponse[]>([]);
  const [connectedStudents, setConnectedStudents] = useState<string[]>([]);
  const [isQuestionHidden, setIsQuestionHidden] = useState(true);

  // Tab State for Question Input Mode
  const [inputMode, setInputMode] = useState<'csv' | 'manual'>('csv');

  // 1. Fetch active session state once room is initialized
  useEffect(() => {
    if (!isSessionActive) return;

    const fetchExistingSession = async () => {
      const { data } = await supabase
        .from('sessions')
        .select('*')
        .eq('session_code', sessionCode)
        .single();

      if (data && data.current_question) {
        setQuestions((prev) => (prev.length === 0 ? [data.current_question] : prev));
        setSessionState((data.session_state as SessionState) || 'waiting');
      }
    };

    fetchExistingSession();
  }, [isSessionActive, sessionCode]);

  // 2. Real-time student presence listener
  useEffect(() => {
    if (!isSessionActive) return;

    const formattedCode = sessionCode.trim().toUpperCase();
    const presenceChannel = supabase.channel(`room_${formattedCode}`);

    presenceChannel
      .on('presence', { event: 'sync' }, () => {
        const state = presenceChannel.presenceState();
        
        const namesSet = new Set<string>();
        Object.values(state).forEach((presences) => {
          (
            presences as Array<{ name?: string; studentName?: string; user?: string }>
          ).forEach((p) => {
            const studentName = p.user || p.name || p.studentName;
            if (studentName) {
              namesSet.add(studentName);
            }
          });
        });

        setConnectedStudents(Array.from(namesSet));
      })
      .subscribe();

    return () => {
      supabase.removeChannel(presenceChannel);
    };
  }, [isSessionActive, sessionCode]);

  // 3. Listen for locked answers AND full responses for current room
  useEffect(() => {
    if (!isSessionActive || questions.length === 0) return;

    const formattedCode = sessionCode.trim().toUpperCase();
    const currentQuestion = questions[currentQuestionIndex];
    if (!currentQuestion) return;

    const fetchResponses = async () => {
      const { data, error } = await supabase
        .from('responses')
        .select('*')
        .eq('session_code', formattedCode);

      if (!error && data) {
        const mappedResponses: StudentResponse[] = data.map((r) => ({
          studentName: r.student_name || r.studentName,
          questionIndex: r.question_index ?? currentQuestionIndex,
          // Robust fallback check for column naming
          selectedOptionIndex:
            r.selected_option_index !== undefined && r.selected_option_index !== null
              ? r.selected_option_index
              : r.selected_option !== undefined && r.selected_option !== null
              ? r.selected_option
              : r.selectedOptionIndex,
          lockedAtTimestamp: r.locked_at ? new Date(r.locked_at).getTime() : Date.now(),
          questionShownTimestamp: r.question_shown_at ? new Date(r.question_shown_at).getTime() : Date.now(),
        }));

        setResponses(mappedResponses);

        const currentQCount = mappedResponses.filter(
          (r) => r.questionIndex === currentQuestionIndex
        ).length;
        setLockedCount(currentQCount);
      }
    };

    fetchResponses();

    const channelName = `responses_${formattedCode}_${Date.now()}`;
    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'responses',
          filter: `session_code=eq.${formattedCode}`,
        },
        (payload) => {
          console.log('⚡ Realtime response event received:', payload);
          fetchResponses();
        }
      )
      .subscribe((status) => {
        console.log('📡 Channel status:', status);
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isSessionActive, currentQuestionIndex, sessionCode, questions]);

  const handleStartSession = async (e: React.SubmitEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const formattedCode = sessionCode.trim().toUpperCase();

    if (!formattedCode) {
      setErrorMsg('Please enter a room code.');
      return;
    }

    const { error } = await supabase.from('sessions').upsert(
      {
        session_code: formattedCode,
        session_state: 'waiting',
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'session_code' }
    );

    if (error) {
      console.error('Error creating session:', error.message);
      setErrorMsg('Could not initialize session room. Try again.');
      return;
    }

    setSessionCode(formattedCode);
    setIsSessionActive(true);
  };

  const broadcastToSupabase = async (
    newState: SessionState,
    targetQuestion: QuestionData | null,
    targetIndex?: number
  ) => {
    let questionToBroadcast = targetQuestion;
    if (targetQuestion && !targetQuestion.id) {
      const idx = targetIndex !== undefined ? targetIndex : currentQuestionIndex;
      questionToBroadcast = { ...targetQuestion, id: `q_${idx}` };
    }

    const { error } = await supabase.from('sessions').upsert(
      {
        session_code: sessionCode,
        session_state: newState,
        current_question: questionToBroadcast,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'session_code' }
    );

    if (error) {
      console.error('Error broadcasting session state:', error.message);
    }
  };

  const handleQuestionsLoaded = (loaded: QuestionData[]) => {
    const normalizedQuestions = loaded.map((q, idx) => ({
      ...q,
      id: q.id || `q_${idx}_${Date.now()}`,
    }));

    setQuestions(normalizedQuestions);
    setCurrentQuestionIndex(0);
    setSessionState('accepting_answers');
    setLockedCount(0);
    setIsQuestionHidden(true);
    broadcastToSupabase('waiting', null);
  };

  const handleAddManualQuestion = (newQuestion: QuestionData) => {
    setQuestions((prev) => [...prev, newQuestion]);
  };

  const handleUpdateQuestion = (updatedQuestion: QuestionData, index: number) => {
    const updatedQuestions = [...questions];
    updatedQuestions[index] = updatedQuestion;
    setQuestions(updatedQuestions);

    if (!isQuestionHidden && index === currentQuestionIndex) {
      broadcastToSupabase(sessionState, updatedQuestion, index);
    }
  };

  const handleStateChange = (newState: SessionState) => {
    setSessionState(newState);
    const activeQuestion = isQuestionHidden ? null : (questions[currentQuestionIndex] || null);
    broadcastToSupabase(newState, activeQuestion);
  };

  const handleNavigate = (newIdx: number) => {
    setCurrentQuestionIndex(newIdx);
    setSessionState('accepting_answers');
    setLockedCount(0);

    if (isQuestionHidden) {
      broadcastToSupabase('waiting', null);
    } else {
      const nextQuestion = questions[newIdx] || null;
      broadcastToSupabase('accepting_answers', nextQuestion, newIdx);
    }
  };

  const handleToggleVisibility = (hidden: boolean) => {
    setIsQuestionHidden(hidden);
    if (hidden) {
      broadcastToSupabase('waiting', null);
    } else {
      const activeQuestion = questions[currentQuestionIndex] || null;
      broadcastToSupabase(sessionState, activeQuestion);
    }
  };

  const handleDeleteQuestion = (indexToDelete: number) => {
    const updatedQuestions = questions.filter((_, idx) => idx !== indexToDelete);
    setQuestions(updatedQuestions);

    if (updatedQuestions.length === 0) {
      setCurrentQuestionIndex(0);
      setLockedCount(0);
      setIsQuestionHidden(true);
      broadcastToSupabase('waiting', null);
    } else {
      const nextIdx = Math.min(currentQuestionIndex, updatedQuestions.length - 1);
      setCurrentQuestionIndex(nextIdx);
      setLockedCount(0);
      setSessionState('accepting_answers');

      if (isQuestionHidden) {
        broadcastToSupabase('waiting', null);
      } else {
        broadcastToSupabase('accepting_answers', updatedQuestions[nextIdx], nextIdx);
      }
    }
  };

  if (!isSessionActive) {
    return (
      <div className="min-h-screen bg-glass-mesh p-4 flex items-center justify-center font-sans">
        <div className="glass-card w-full max-w-md rounded-3xl p-8 space-y-6 shadow-2xl">
          <div className="text-center space-y-2">
            <div className="text-4xl">👨‍🏫</div>
            <h1 className="text-2xl font-bold text-slate-800">Host Live Session</h1>
            <p className="text-xs text-slate-500">
              Create a unique Room Code for your tutees before broadcasting questions.
            </p>
          </div>

          <form onSubmit={handleStartSession} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Room Code / Class ID
              </label>
              <input
                type="text"
                placeholder="e.g. CALC-101"
                value={sessionCode}
                onChange={(e) => setSessionCode(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl bg-white/70 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 font-mono text-sm tracking-wider uppercase"
              />
            </div>

            {errorMsg && (
              <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 p-3 rounded-xl text-center">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              className="w-full py-3.5 px-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition-all shadow-md active:scale-[0.99] cursor-pointer"
            >
              Open Room & Continue →
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-glass-mesh p-4 md:p-12 flex flex-col items-center font-sans">
      <div className="w-full max-w-4xl space-y-6">
        {/* Toggle between CSV and Manual Input */}
        <div className="flex items-center gap-2 p-1.5 bg-slate-200/60 backdrop-blur rounded-2xl w-fit text-xs font-semibold">
          <button
            onClick={() => setInputMode('csv')}
            className={`px-4 py-2 rounded-xl transition-all cursor-pointer ${
              inputMode === 'csv'
                ? 'bg-white text-indigo-600 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            📁 Upload CSV
          </button>
          <button
            onClick={() => setInputMode('manual')}
            className={`px-4 py-2 rounded-xl transition-all cursor-pointer ${
              inputMode === 'manual'
                ? 'bg-white text-indigo-600 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            ✏️ Manual Input
          </button>
        </div>

        {/* Input Forms */}
        {inputMode === 'csv' ? (
          <CsvUploader onQuestionsLoaded={handleQuestionsLoaded} />
        ) : (
          <ManualQuestionForm onAddQuestion={handleAddManualQuestion} />
        )}

        <TutorDashboard
          sessionCode={sessionCode}
          questions={questions}
          sessionState={sessionState}
          currentQuestionIndex={currentQuestionIndex}
          lockedCount={lockedCount}
          responses={responses}
          connectedStudents={connectedStudents}
          isQuestionHidden={isQuestionHidden}
          onStateChange={handleStateChange}
          onNavigate={handleNavigate}
          onToggleVisibility={handleToggleVisibility}
          onDeleteQuestion={handleDeleteQuestion}
          onUpdateQuestion={handleUpdateQuestion}
        />
      </div>
    </div>
  );
}