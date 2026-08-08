'use client';

import React, { useState } from 'react';
import Papa from 'papaparse';
import { QuestionData } from '@/components/TuteeView';

interface CsvUploaderProps {
  onQuestionsLoaded: (questions: QuestionData[]) => void;
}

export function CsvUploader({ onQuestionsLoaded }: CsvUploaderProps) {
  const [errorMsg, setErrorMsg] = useState('');
  const [fileName, setFileName] = useState('');

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setErrorMsg('');

    Papa.parse(file, {
      header: true,
      skipEmptyLines: 'greedy',
      transformHeader: (header) => header.trim().toLowerCase(),
      complete: (results) => {
        const rows = results.data as Record<string, string>[];

        if (!rows || rows.length === 0) {
          setErrorMsg('The uploaded CSV file is empty.');
          return;
        }

        const parsedQuestions: QuestionData[] = [];

        rows.forEach((row, idx) => {
          // Normalize header lookups
          const questionText =
            row['question'] || row['question_text'] || row['question text'] || '';
          const optionA = row['option_a'] || row['option a'] || row['a'] || '';
          const optionB = row['option_b'] || row['option b'] || row['b'] || '';
          const optionC = row['option_c'] || row['option c'] || row['c'] || '';
          const optionD = row['option_d'] || row['option d'] || row['d'] || '';
          const correctRaw = (
            row['correct_option'] ||
            row['correct'] ||
            row['answer'] ||
            '0'
          )
            .trim()
            .toUpperCase();
          const explanation = row['explanation'] || row['solution'] || '';
          const topic = row['topic'] || row['category'] || 'General';
          const imageUrl = row['image_url'] || row['image'] || '';

          // Skip completely empty or invalid rows
          if (!questionText.trim()) return;

          // Determine Correct Option Index (A/B/C/D or 0/1/2/3)
          let correctIdx = 0;
          if (correctRaw === 'B' || correctRaw === '1') correctIdx = 1;
          else if (correctRaw === 'C' || correctRaw === '2') correctIdx = 2;
          else if (correctRaw === 'D' || correctRaw === '3') correctIdx = 3;

          parsedQuestions.push({
            id: `q_csv_${idx}_${Date.now()}`,
            topic: topic.trim(),
            question_text: questionText.trim(),
            options: [
              optionA.trim() || 'Option A',
              optionB.trim() || 'Option B',
              optionC.trim() || 'Option C',
              optionD.trim() || 'Option D',
            ],
            correct_option_index: correctIdx,
            explanation: explanation.trim(),
            image_url: imageUrl.trim() || undefined,
          });
        });

        if (parsedQuestions.length === 0) {
          setErrorMsg(
            'Could not parse any valid questions. Please ensure your CSV has "question", "option_a", "option_b", "option_c", "option_d", and "correct" headers.'
          );
          return;
        }

        onQuestionsLoaded(parsedQuestions);
      },
      error: (error) => {
        setErrorMsg(`CSV Parsing Error: ${error.message}`);
      },
    });
  };

  return (
    <div className="glass-card rounded-3xl p-6 shadow-xl border border-white/20 bg-white/60 space-y-4 font-sans">
      <div>
        <h2 className="text-lg font-bold text-slate-800">Upload CSV Question Set</h2>
        <p className="text-xs text-slate-500">
          Upload a standard CSV file with headers: <code className="bg-slate-100 px-1 py-0.5 rounded text-indigo-600 font-mono">topic, question, option_a, option_b, option_c, option_d, correct, explanation</code>
        </p>
      </div>

      <div className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-slate-300 hover:border-indigo-400 rounded-2xl bg-white/50 transition-all text-center">
        <label className="w-full cursor-pointer flex flex-col items-center justify-center space-y-2">
          <span className="text-3xl">📁</span>
          <span className="text-xs font-bold text-slate-700">
            {fileName ? `Selected: ${fileName}` : 'Click or Drag CSV file here'}
          </span>
          <span className="text-[10px] text-slate-400">Supports .csv files</span>
          <input
            type="file"
            accept=".csv"
            onChange={handleFileUpload}
            className="hidden"
          />
        </label>
      </div>

      {errorMsg && (
        <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 p-3 rounded-xl text-center">
          {errorMsg}
        </p>
      )}
    </div>
  );
}