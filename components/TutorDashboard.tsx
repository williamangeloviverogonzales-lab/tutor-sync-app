'use client';

import React, { useState, useEffect } from 'react';
import { QuestionData, SessionState } from '@/components/TuteeView';
import { KatexText } from '@/components/KatexText';
import { TutorScoreboard, StudentResponse } from '@/components/TutorScoreboard';

interface TutorDashboardProps {
  sessionCode: string;
  questions: QuestionData[];
  sessionState: SessionState;
  currentQuestionIndex: number;
  lockedCount: number;
  connectedStudents: string[];
  isQuestionHidden: boolean;
  responses?: StudentResponse[];
  onStateChange: (newState: SessionState) => void;
  onNavigate: (newIdx: number) => void;
  onToggleVisibility: (hidden: boolean) => void;
  onDeleteQuestion: (indexToDelete: number) => void;
  onUpdateQuestion: (updatedQuestion: QuestionData, index: number) => void;
}

export function TutorDashboard({
  sessionCode,
  questions,
  sessionState,
  currentQuestionIndex,
  lockedCount,
  connectedStudents,
  isQuestionHidden,
  responses = [],
  onStateChange,
  onNavigate,
  onToggleVisibility,
  onDeleteQuestion,
  onUpdateQuestion,
}: TutorDashboardProps) {
  const currentQuestion = questions[currentQuestionIndex] || null;

  // Edit Mode State
  const [isEditing, setIsEditing] = useState(false);
  const [editTopic, setEditTopic] = useState('');
  const [editQuestionText, setEditQuestionText] = useState('');
  const [editOptions, setEditOptions] = useState<[string, string, string, string]>(['', '', '', '']);
  const [editCorrectIdx, setEditCorrectIdx] = useState<number>(0);
  const [editExplanation, setEditExplanation] = useState('');
  const [editImageUrl, setEditImageUrl] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (currentQuestion) {
      setEditTopic(currentQuestion.topic || '');
      setEditQuestionText(currentQuestion.question_text || '');
      setEditOptions(
        currentQuestion.options
          ? ([...currentQuestion.options] as [string, string, string, string])
          : ['', '', '', '']
      );
      setEditCorrectIdx(currentQuestion.correct_option_index ?? 0);
      setEditExplanation(currentQuestion.explanation || '');
      setEditImageUrl(currentQuestion.image_url || '');
      setIsEditing(false);
    }
  }, [currentQuestionIndex, currentQuestion]);

  const handleSaveEdit = () => {
    if (!currentQuestion) return;

    const updated: QuestionData = {
      ...currentQuestion,
      topic: editTopic.trim() || 'General',
      question_text: editQuestionText.trim(),
      options: editOptions.map((opt) => opt.trim()) as [string, string, string, string],
      correct_option_index: editCorrectIdx,
      explanation: editExplanation.trim(),
      image_url: editImageUrl.trim() || undefined,
    };

    onUpdateQuestion(updated, currentQuestionIndex);
    setIsEditing(false);
  };

  const handleOptionEditChange = (idx: number, val: string) => {
    const updatedOpts = [...editOptions] as [string, string, string, string];
    updatedOpts[idx] = val;
    setEditOptions(updatedOpts);
  };

  const processFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setEditImageUrl(event.target.result as string);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      processFile(file);
    }
  };

  if (questions.length === 0 || !currentQuestion) {
    return (
      <div className="glass-card rounded-3xl p-8 text-center text-slate-500 shadow-xl border border-white/20 bg-white/60">
        <p className="font-semibold text-sm">No questions loaded yet.</p>
        <p className="text-xs text-slate-400 mt-1">
          Upload a CSV or add a manual question above to get started.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-3xl p-6 md:p-8 shadow-xl border border-white/20 bg-white/60 space-y-6 font-sans">
        {/* Header Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/60 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-indigo-100 text-indigo-700 font-mono text-xs font-bold">
                Room: {sessionCode}
              </span>

              {/* Connected Students Badge with Hover Popover */}
              <div className="relative group">
                <span className="px-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer transition-all flex items-center gap-1">
                  👥 {connectedStudents.length} Connected
                </span>

                {/* Hover Dropdown */}
                <div className="absolute left-0 top-full mt-2 hidden group-hover:block w-48 bg-white rounded-2xl shadow-xl border border-slate-200/80 p-3 z-50 animate-fadeIn">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Connected Students
                  </span>
                  {connectedStudents.length === 0 ? (
                    <p className="text-xs text-slate-400 italic">No students in room</p>
                  ) : (
                    <ul className="space-y-1 max-h-40 overflow-y-auto divide-y divide-slate-100">
                      {connectedStudents.map((name, i) => (
                        <li key={i} className="text-xs font-semibold text-slate-700 pt-1 flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                          {name}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => onToggleVisibility(!isQuestionHidden)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer ${
                isQuestionHidden
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'bg-amber-500 hover:bg-amber-600 text-white'
              }`}
            >
              {isQuestionHidden ? '👁️ Show Question to Tutees' : '🙈 Hide Question'}
            </button>

            {sessionState === 'accepting_answers' && (
              <>
                <button
                  onClick={() => onStateChange('locked')}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold transition-all shadow-sm cursor-pointer"
                >
                  🔒 Lock Answers
                </button>
                <button
                  onClick={() => onStateChange('revealed')}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-sm cursor-pointer"
                >
                  ✨ Reveal Solution
                </button>
              </>
            )}

            {sessionState === 'locked' && (
              <button
                onClick={() => onStateChange('revealed')}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-sm cursor-pointer"
              >
                ✨ Reveal Solution
              </button>
            )}

            {sessionState === 'revealed' && (
              <button
                onClick={() => onStateChange('accepting_answers')}
                className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold transition-all shadow-sm cursor-pointer"
              >
                🔄 Reset / Accept Answers Again
              </button>
            )}
          </div>
        </div>

        {/* Main Question View */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Question {currentQuestionIndex + 1} of {questions.length} • {currentQuestion.topic}
            </span>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsEditing(!isEditing)}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-all cursor-pointer"
              >
                {isEditing ? '✖️ Cancel Edit' : '✏️ Edit Question'}
              </button>

              <button
                onClick={() => onDeleteQuestion(currentQuestionIndex)}
                className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-semibold transition-all cursor-pointer"
              >
                🗑️ Delete
              </button>
            </div>
          </div>

          {/* EDIT FORM VIEW */}
          {isEditing ? (
            <div className="space-y-4 bg-slate-50/80 p-5 rounded-2xl border border-slate-200 text-xs">
              <h3 className="font-bold text-slate-800 text-sm">
                Editing Question #{currentQuestionIndex + 1}
              </h3>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Topic</label>
                <input
                  type="text"
                  value={editTopic}
                  onChange={(e) => setEditTopic(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Question Text</label>
                <textarea
                  rows={2}
                  value={editQuestionText}
                  onChange={(e) => setEditQuestionText(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                {editQuestionText && (
                  <div className="mt-2 p-2 bg-white rounded-lg border border-slate-200 text-slate-800">
                    <KatexText content={editQuestionText} />
                  </div>
                )}
              </div>

              {/* IMAGE DROPBOX SECTION */}
              <div className="space-y-2">
                <label className="block font-semibold text-slate-700">Attach Question Image</label>
                {editImageUrl ? (
                  <div className="relative inline-block border border-slate-200 rounded-2xl overflow-hidden bg-white p-2">
                    <img
                      src={editImageUrl}
                      alt="Question visual"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = 'none';
                      }}
                      className="max-h-48 rounded-xl object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => setEditImageUrl('')}
                      className="mt-2 px-3 py-1 bg-rose-500 hover:bg-rose-600 text-white rounded-lg text-xs font-bold transition-all cursor-pointer block"
                    >
                      🗑️ Remove Image
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    <div
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                      className={`flex flex-col items-center justify-center p-4 border-2 border-dashed rounded-2xl cursor-pointer bg-white transition-all text-center ${
                        isDragging ? 'border-indigo-500 bg-indigo-50/50' : 'border-slate-300 hover:border-indigo-400'
                      }`}
                    >
                      <label className="w-full h-full cursor-pointer flex flex-col items-center justify-center">
                        <span className="text-xs font-bold text-slate-600">📁 Drop Image or Click to Browse</span>
                        <span className="text-[10px] text-slate-400">PNG, JPG, SVG</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleFileUpload}
                          className="hidden"
                        />
                      </label>
                    </div>

                    <div className="flex flex-col justify-center gap-1 bg-white p-3 border border-slate-200 rounded-2xl">
                      <span className="text-xs font-semibold text-slate-600">Or Paste Image URL:</span>
                      <input
                        type="text"
                        placeholder="https://example.com/graph.png"
                        value={editImageUrl}
                        onChange={(e) => setEditImageUrl(e.target.value)}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <label className="block font-semibold text-slate-700">Options</label>
                {editOptions.map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="editCorrectOption"
                      checked={editCorrectIdx === idx}
                      onChange={() => setEditCorrectIdx(idx)}
                      className="w-4 h-4 text-indigo-600 cursor-pointer"
                    />
                    <span className="font-mono font-bold text-slate-500 w-4">
                      {String.fromCharCode(65 + idx)}.
                    </span>
                    <input
                      type="text"
                      value={opt}
                      onChange={(e) => handleOptionEditChange(idx, e.target.value)}
                      className="flex-1 px-3 py-2 rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Explanation</label>
                <textarea
                  rows={2}
                  value={editExplanation}
                  onChange={(e) => setEditExplanation(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveEdit}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-sm cursor-pointer"
                >
                  💾 Save Changes
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className={`grid gap-4 ${currentQuestion.image_url ? 'grid-cols-1 md:grid-cols-3' : 'grid-cols-1'}`}>
                <div className={`${currentQuestion.image_url ? 'md:col-span-2' : ''} space-y-4`}>
                  <h2 className="text-xl font-bold text-slate-800 leading-snug">
                    <KatexText content={currentQuestion.question_text || ''} />
                  </h2>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {currentQuestion.options.map((opt, idx) => {
                      const isCorrect = idx === currentQuestion.correct_option_index;
                      return (
                        <div
                          key={idx}
                          className={`p-4 rounded-2xl border text-sm font-medium transition-all ${
                            sessionState === 'revealed' && isCorrect
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-900 ring-2 ring-emerald-400'
                              : 'bg-white/70 border-slate-200 text-slate-700'
                          }`}
                        >
                          <span className="font-mono font-bold mr-2 text-indigo-600">
                            {String.fromCharCode(65 + idx)}.
                          </span>
                          <KatexText content={opt} />
                        </div>
                      );
                    })}
                  </div>
                </div>

                {currentQuestion.image_url && (
                  <div className="flex items-center justify-center p-3 bg-white/80 border border-slate-200/80 rounded-2xl shadow-sm">
                    <img
                      src={currentQuestion.image_url}
                      alt="Question Diagram"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = 'none';
                      }}
                      className="max-h-64 rounded-xl object-contain"
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer Navigation */}
        <div className="flex items-center justify-between border-t border-slate-200/60 pt-4">
          <div className="flex items-center gap-2">
            <button
              disabled={currentQuestionIndex === 0}
              onClick={() => onNavigate(currentQuestionIndex - 1)}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
            >
              ← Previous
            </button>
            <button
              disabled={currentQuestionIndex === questions.length - 1}
              onClick={() => onNavigate(currentQuestionIndex + 1)}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
            >
              Next →
            </button>
          </div>

          <div className="text-xs font-semibold text-slate-500">
            Answers Locked: <span className="font-bold text-indigo-600">{lockedCount}</span> /{' '}
            {connectedStudents.length} Students
          </div>
        </div>
      </div>

      {/* TUTOR-ONLY SCOREBOARD AT BOTTOM */}
      <TutorScoreboard
        questions={questions}
        responses={responses}
        connectedStudents={connectedStudents}
        sessionState={sessionState}
        currentQuestionIndex={currentQuestionIndex}
      />
    </div>
  );
}