'use client';

import React, { useState } from 'react';
import { QuestionData } from '@/components/TuteeView';

interface ManualQuestionFormProps {
  onAddQuestion: (question: QuestionData) => void;
}

export function ManualQuestionForm({ onAddQuestion }: ManualQuestionFormProps) {
  const [topic, setTopic] = useState('');
  const [questionText, setQuestionText] = useState('');
  const [options, setOptions] = useState<string[]>(['', '', '', '']);
  const [correctIdx, setCorrectIdx] = useState<number>(0);
  const [explanation, setExplanation] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleOptionChange = (index: number, value: string) => {
    const updated = [...options];
    updated[index] = value;
    setOptions(updated);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!questionText.trim()) {
      setErrorMsg('Please enter a question text.');
      return;
    }

    if (options.some((opt) => !opt.trim())) {
      setErrorMsg('Please fill out all 4 options.');
      return;
    }

    const newQuestion: QuestionData = {
      id: `q_manual_${Date.now()}`,
      topic: topic.trim() || 'General',
      question_text: questionText.trim(), // Fixed key name mismatch
      options: options.map((opt) => opt.trim()) as [string, string, string, string],
      correct_option_index: correctIdx,
      explanation: explanation.trim() || 'No explanation provided.',
      image_url: imageUrl.trim() || undefined,
    };

    onAddQuestion(newQuestion);

    // Reset form fields
    setQuestionText('');
    setOptions(['', '', '', '']);
    setCorrectIdx(0);
    setExplanation('');
    setImageUrl('');
    setSuccessMsg('Question added successfully!');

    setTimeout(() => setSuccessMsg(''), 3000);
  };

  return (
    <div className="glass-card rounded-3xl p-6 shadow-xl border border-white/20 bg-white/60 space-y-4">
      <div className="flex items-center space-y-1">
        <div>
          <h2 className="text-lg font-bold text-slate-800">Add Question Manually</h2>
          <p className="text-xs text-slate-500">
            Create a question on the fly without needing a CSV file.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 text-xs font-sans">
        {/* Topic Input */}
        <div>
          <label className="block font-semibold text-slate-700 mb-1">
            Topic / Category (Optional)
          </label>
          <input
            type="text"
            placeholder="e.g. Calculus - Derivatives"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-white/80 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800"
          />
        </div>

        {/* Question Text Input */}
        <div>
          <label className="block font-semibold text-slate-700 mb-1">
            Question Text <span className="text-rose-500">*</span>
          </label>
          <textarea
            rows={2}
            placeholder="e.g. What is the derivative of sin(x) with respect to x?"
            value={questionText}
            onChange={(e) => setQuestionText(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-white/80 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800"
          />
        </div>

        {/* Options & Correct Selection */}
        <div className="space-y-2">
          <label className="block font-semibold text-slate-700">
            Answer Options (Select the correct answer radio button) <span className="text-rose-500">*</span>
          </label>

          {options.map((opt, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <input
                type="radio"
                name="correctOption"
                checked={correctIdx === idx}
                onChange={() => setCorrectIdx(idx)}
                className="w-4 h-4 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                title="Mark as correct answer"
              />
              <span className="font-mono font-bold text-slate-500 w-4">
                {String.fromCharCode(65 + idx)}.
              </span>
              <input
                type="text"
                placeholder={`Option ${String.fromCharCode(65 + idx)}`}
                value={opt}
                onChange={(e) => handleOptionChange(idx, e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl bg-white/80 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800"
              />
            </div>
          ))}
        </div>

        {/* Image URL Input (Optional) */}
        <div>
          <label className="block font-semibold text-slate-700 mb-1">
            Image URL (Optional)
          </label>
          <input
            type="text"
            placeholder="e.g. https://example.com/diagram.png"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-white/80 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800"
          />
        </div>

        {/* Explanation Input */}
        <div>
          <label className="block font-semibold text-slate-700 mb-1">
            Explanation / Solution Details (Optional)
          </label>
          <textarea
            rows={2}
            placeholder="e.g. By basic trigonometric differentiation rules, d/dx(sin x) = cos x."
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-white/80 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800"
          />
        </div>

        {/* Feedback Messages */}
        {errorMsg && (
          <p className="font-semibold text-rose-600 bg-rose-50 border border-rose-200 p-2.5 rounded-xl text-center">
            {errorMsg}
          </p>
        )}
        {successMsg && (
          <p className="font-semibold text-emerald-600 bg-emerald-50 border border-emerald-200 p-2.5 rounded-xl text-center">
            {successMsg}
          </p>
        )}

        <button
          type="submit"
          className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold transition-all shadow-md active:scale-[0.99] cursor-pointer"
        >
          + Add Question to List
        </button>
      </form>
    </div>
  );
}