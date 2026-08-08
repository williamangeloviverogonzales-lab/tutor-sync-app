'use client';

import React, { useState, useEffect } from 'react';
import { TuteeView, QuestionData, SessionState } from '@/components/TuteeView';
import { supabase } from '@/lib/supabase';

export default function TuteePage() {
  const [sessionCode, setSessionCode] = useState('');
  const [studentName, setStudentName] = useState('');
  const [hasJoined, setHasJoined] = useState(false);

  const [sessionState, setSessionState] = useState<SessionState>('waiting');
  const [currentQuestion, setCurrentQuestion] = useState<QuestionData | null>(null);
  const [questionShownAt, setQuestionShownAt] = useState<string>(new Date().toISOString());

  // 1. Track Presence in Room Channel
  useEffect(() => {
    if (!hasJoined || !sessionCode || !studentName) return;

    const formattedCode = sessionCode.trim().toUpperCase();
    const presenceChannel = supabase.channel(`room_${formattedCode}`);

    presenceChannel.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await presenceChannel.track({
          studentName: studentName.trim(),
          joinedAt: new Date().toISOString(),
        });
      }
    });

    return () => {
      presenceChannel.untrack();
      supabase.removeChannel(presenceChannel);
    };
  }, [hasJoined, sessionCode, studentName]);

  // 2. Subscribe to room changes from tutor
  useEffect(() => {
    if (!hasJoined || !sessionCode) return;

    const formattedCode = sessionCode.trim().toUpperCase();

    // Fetch initial state
    const fetchSession = async () => {
      const { data } = await supabase
        .from('sessions')
        .select('*')
        .eq('session_code', formattedCode)
        .single();

      if (data) {
        setSessionState((data.session_state as SessionState) || 'waiting');
        setCurrentQuestion(data.current_question || null);
        if (data.updated_at) {
          setQuestionShownAt(data.updated_at);
        }
      }
    };

    fetchSession();

    // Realtime listener for room updates
    const channel = supabase
      .channel(`session:${formattedCode}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'sessions',
          filter: `session_code=eq.${formattedCode}`,
        },
        (payload) => {
          const updated = payload.new as any;
          if (updated && updated.session_code === formattedCode) {
            if (updated.session_state) {
              setSessionState(updated.session_state as SessionState);
            }
            if (updated.current_question !== undefined) {
              setCurrentQuestion(updated.current_question || null);
              // Update timestamp when a new question or state is pushed
              setQuestionShownAt(updated.updated_at || new Date().toISOString());
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [hasJoined, sessionCode]);

  // Handle Locking Answer
  const handleLockAnswer = async (selectedOptionIndex: number) => {
    if (!currentQuestion) return;

    const formattedCode = sessionCode.trim().toUpperCase();
    const qId = currentQuestion.id || 'q_0';

    let qIndex = 0;
    if (currentQuestion.id) {
      const match = currentQuestion.id.match(/^q_(?:csv_|manual_)?(\d+)/);
      if (match && match[1]) {
        qIndex = parseInt(match[1], 10);
      }
    }

    const { error } = await supabase.from('responses').upsert(
      {
        session_code: formattedCode,
        student_name: studentName.trim(),
        question_id: qId,
        question_index: qIndex,
        selected_option_index: selectedOptionIndex,
        locked_at: new Date().toISOString(),
        question_shown_at: questionShownAt, // 👈 Fixes elapsed time computation
      },
      { onConflict: 'session_code,student_name,question_id' }
    );

    if (error) {
      // eslint-disable-next-line no-console
      console.error('Error locking answer:', error.message);
    }
  };

  if (!hasJoined) {
    return (
      <div className="min-h-screen bg-glass-mesh p-4 flex items-center justify-center font-sans">
        <div className="glass-card w-full max-w-md rounded-3xl p-8 space-y-6 shadow-2xl">
          <h1 className="text-2xl font-bold text-slate-800 text-center">Join Tutor Room</h1>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Room Code</label>
              <input
                type="text"
                placeholder="e.g. CALC-101"
                value={sessionCode}
                onChange={(e) => setSessionCode(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl bg-white/70 border border-slate-200 font-mono text-sm uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Your Name</label>
              <input
                type="text"
                placeholder="e.g. Alex"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl bg-white/70 border border-slate-200 text-sm"
              />
            </div>
            <button
              onClick={() => sessionCode.trim() && studentName.trim() && setHasJoined(true)}
              className="w-full py-3.5 rounded-2xl bg-indigo-600 text-white font-semibold text-sm cursor-pointer hover:bg-indigo-700 transition-all active:scale-[0.99]"
            >
              Enter Room →
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <TuteeView
      studentName={studentName}
      sessionCode={sessionCode}
      sessionState={sessionState}
      currentQuestion={currentQuestion}
      onLockAnswer={handleLockAnswer}
    />
  );
}