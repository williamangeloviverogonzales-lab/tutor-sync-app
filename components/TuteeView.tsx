'use client';

import React, { useState, useEffect } from 'react';
import { KatexText } from '@/components/KatexText';

export type SessionState = 'waiting' | 'accepting_answers' | 'locked' | 'revealed';

export interface QuestionData {
  id?: string;
  topic?: string;
  question_text: string;
  options: [string, string, string, string];
  correct_option_index?: number;
  explanation?: string;
  image_url?: string;
}

interface TuteeViewProps {
  studentName: string;
  sessionCode: string;
  sessionState: SessionState;
  currentQuestion: QuestionData | null;
  onLockAnswer: (selectedOptionIndex: number) => void;
}

export function TuteeView({
  studentName,
  sessionCode,
  sessionState,
  currentQuestion,
  onLockAnswer,
}: TuteeViewProps) {
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);

  // Reset state on new question or room state change
  useEffect(() => {
    if (sessionState === 'accepting_answers') {
      setSelectedOption(null);
      setIsLocked(false);
    }
  }, [currentQuestion?.id, currentQuestion?.question_text, sessionState]);

  const handleSelectOption = (index: number) => {
    if (isLocked || sessionState !== 'accepting_answers') return;
    setSelectedOption(index);
  };

  const handleLockIn = () => {
    if (selectedOption === null || isLocked || sessionState !== 'accepting_answers') return;
    setIsLocked(true);
    onLockAnswer(selectedOption);
  };

  if (sessionState === 'waiting' || !currentQuestion) {
    return (
      <div className="min-h-screen bg-glass-mesh p-4 flex items-center justify-center font-sans">
        <div className="glass-card w-full max-w-md rounded-3xl p-8 text-center space-y-4 shadow-2xl">
          <div className="text-4xl animate-bounce">⏳</div>
          <h2 className="text-xl font-bold text-slate-800">Waiting for Tutor</h2>
          <p className="text-xs text-slate-500">
            Welcome <span className="font-semibold text-indigo-600">{studentName}</span>! Your tutor will display the next question shortly for room{' '}
            <span className="font-mono font-bold text-slate-700">{sessionCode}</span>.
          </p>
        </div>
      </div>
    );
  }

  const isRevealed = sessionState === 'revealed';
  const isLockedState = sessionState === 'locked' || isLocked;

  return (
    <div className="min-h-screen bg-glass-mesh p-4 md:p-12 flex flex-col items-center justify-center font-sans">
      <div className="w-full max-w-2xl space-y-6">
        {/* Header Bar */}
        <div className="glass-card rounded-2xl p-4 flex items-center justify-between shadow-lg border border-white/20 bg-white/60">
          <div>
            <span className="text-xs font-semibold text-slate-500 block">Student</span>
            <span className="text-sm font-bold text-slate-800">{studentName}</span>
          </div>
          <div className="text-right">
            <span className="text-xs font-semibold text-slate-500 block">Room Code</span>
            <span className="text-sm font-mono font-bold text-indigo-600 uppercase">
              {sessionCode}
            </span>
          </div>
        </div>

        {/* Main Question Card */}
        <div className="glass-card rounded-3xl p-6 md:p-8 shadow-xl border border-white/20 bg-white/60 space-y-6">
          {currentQuestion.topic && (
            <span className="inline-block px-3 py-1 rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold tracking-wider uppercase">
              {currentQuestion.topic}
            </span>
          )}

          <div className="text-lg md:text-xl font-bold text-slate-800 leading-relaxed">
            <KatexText content={currentQuestion.question_text || ''} />
          </div>

          {/* Question Visual Image */}
          {currentQuestion.image_url && (
            <div className="flex justify-center my-4">
              <img
                src={currentQuestion.image_url}
                alt="Question diagram"
                onClick={() => setIsZoomed(true)}
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = 'none';
                }}
                className="max-h-80 w-auto max-w-full object-contain rounded-2xl border border-slate-200/80 shadow-md cursor-zoom-in hover:opacity-95 transition-all"
              />
            </div>
          )}

          {/* Option Choices */}
          <div className="space-y-3">
            {currentQuestion.options.map((optionText, idx) => {
              const isSelected = selectedOption === idx;
              const isCorrect = idx === currentQuestion.correct_option_index;

              let optionStyle =
                'bg-white/70 border-slate-200 text-slate-800 hover:bg-white/90 cursor-pointer';

              if (isRevealed) {
                if (isCorrect) {
                  optionStyle = 'bg-emerald-100 border-emerald-400 text-emerald-900 ring-2 ring-emerald-400 font-semibold';
                } else if (isSelected && !isCorrect) {
                  optionStyle = 'bg-rose-100 border-rose-300 text-rose-900 line-through';
                } else {
                  optionStyle = 'bg-white/40 border-slate-200 text-slate-400 opacity-60';
                }
              } else if (isSelected) {
                optionStyle =
                  'bg-indigo-50 border-indigo-500 text-indigo-900 ring-2 ring-indigo-400 font-semibold';
              }

              return (
                <button
                  key={idx}
                  disabled={isLockedState || isRevealed}
                  onClick={() => handleSelectOption(idx)}
                  className={`w-full text-left p-4 rounded-2xl border transition-all duration-200 flex items-center gap-3 text-sm font-medium shadow-sm ${optionStyle}`}
                >
                  <span
                    className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-bold font-mono ${
                      isSelected
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <div className="flex-1">
                    <KatexText content={optionText} />
                  </div>
                  {isRevealed && isCorrect && <span className="text-emerald-600 text-base font-bold">✓</span>}
                  {isRevealed && isSelected && !isCorrect && <span className="text-rose-600 text-base font-bold">✗</span>}
                </button>
              );
            })}
          </div>

          {/* Submit Action */}
          {!isRevealed && (
            <button
              disabled={selectedOption === null || isLockedState}
              onClick={handleLockIn}
              className={`w-full py-4 rounded-2xl font-bold text-sm transition-all shadow-md ${
                isLocked
                  ? 'bg-emerald-600 text-white cursor-default'
                  : selectedOption !== null
                  ? 'bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer active:scale-[0.99]'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              {isLocked ? '🔒 Answer Locked' : 'Lock In Answer'}
            </button>
          )}

          {/* Solution Explanation when Revealed */}
          {isRevealed && currentQuestion.explanation && (
            <div className="p-5 rounded-2xl bg-indigo-50/80 border border-indigo-100 space-y-2 text-xs">
              <span className="font-bold text-indigo-900 block text-xs uppercase tracking-wider">
                💡 Explanation / Solution:
              </span>
              <div className="text-indigo-950 leading-relaxed font-sans">
                <KatexText content={currentQuestion.explanation} />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Lightbox Modal for Zooming Diagram */}
      {isZoomed && currentQuestion.image_url && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4 cursor-zoom-out"
          onClick={() => setIsZoomed(false)}
        >
          <div className="relative max-w-4xl max-h-[90vh]">
            <img
              src={currentQuestion.image_url}
              alt="Zoomed diagram"
              className="max-h-[85vh] max-w-full rounded-2xl object-contain shadow-2xl"
            />
            <span className="absolute top-2 right-2 bg-black/60 text-white px-3 py-1 rounded-full text-xs font-bold">
              Click anywhere to close
            </span>
          </div>
        </div>
      )}
    </div>
  );
}