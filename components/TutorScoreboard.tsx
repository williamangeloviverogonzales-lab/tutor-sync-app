'use client';

import React, { useState } from 'react';
import { QuestionData, SessionState } from './TuteeView';

export interface StudentResponse {
  studentName: string;
  questionIndex: number;
  selectedOptionIndex: number | null; // null = No Answer
  lockedAtTimestamp: number | null;   // Epoch ms when locked
  questionShownTimestamp: number;     // Epoch ms when question was pushed
}

interface TutorScoreboardProps {
  questions: QuestionData[];
  responses: StudentResponse[];
  connectedStudents: string[];
  sessionState?: SessionState;
  currentQuestionIndex?: number;
}

export const TutorScoreboard: React.FC<TutorScoreboardProps> = ({
  questions,
  responses,
  connectedStudents,
  sessionState = 'accepting_answers',
  currentQuestionIndex = 0,
}) => {
  const [copied, setCopied] = useState(false);

  // Format elapsed time in seconds
  const formatTimeElapsed = (shownTs: number, lockedTs: number | null) => {
    if (!lockedTs) return '—';
    const elapsedSeconds = ((lockedTs - shownTs) / 1000).toFixed(1);
    return `${elapsedSeconds}s`;
  };

  // Safe LaTeX string cleanup preserving math commands and braces {}
  const cleanLatexText = (str: string) => {
    if (!str) return '';
    return str
      .replace(/([&%#_])/g, '\\$1') // Escape table control chars (&, %, #, _)
      .replace(/\r?\n|\r/g, ' ');   // Remove line breaks
  };

  // Generate full, compilable standalone LaTeX document
  const handleExportLatex = () => {
    let latex = `% Live Tutor Scoreboard Export\n`;
    latex += `\\documentclass[11pt]{article}\n`;
    latex += `\\usepackage[utf8]{inputenc}\n`;
    latex += `\\usepackage[margin=1in]{geometry}\n`;
    latex += `\\usepackage{amsmath,amssymb}\n`;
    latex += `\\usepackage{array}\n`;
    latex += `\\usepackage{booktabs}\n`;
    latex += `\\usepackage{xcolor}\n\n`; // Enables colored text (blue/red)
    latex += `\\title{Live Tutor Scoreboard Summary}\n`;
    latex += `\\author{William Angelo V. Gonzales}\n`;
    latex += `\\date{\\today}\n\n`;
    latex += `\\begin{document}\n\n`;
    latex += `\\maketitle\n\n`;
    latex += `\\begin{table}[htbp]\n`;
    latex += `  \\centering\n`;
    latex += `  \\caption{Live Tutor Scoreboard Summary}\n`;
    latex += `  \\label{tab:tutor_scoreboard}\n`;
    latex += `  \\begin{tabular}{|c|p{4.5cm}|l|p{3.5cm}|c|r|}\n`;
    latex += `    \\hline\n`;
    latex += `    \\textbf{\\#} & \\textbf{Question Prompt} & \\textbf{Student} & \\textbf{Chosen Answer} & \\textbf{Result} & \\textbf{Time} \\\\\n`;
    latex += `    \\hline\\hline\n`;

    let totalCorrectRoom = 0;
    let totalAnsweredRoom = 0;

    questions.forEach((q, qIdx) => {
      const qResponses = responses.filter((r) => r.questionIndex === qIdx);
      const isRevealedForThisQ =
        qIdx < currentQuestionIndex ||
        (qIdx === currentQuestionIndex && sessionState === 'revealed');

      connectedStudents.forEach((student) => {
        const response = qResponses.find((r) => r.studentName === student) || null;
        const chosenIdx = response?.selectedOptionIndex ?? null;
        const isAnswered = chosenIdx !== null;
        const isCorrect = isAnswered && chosenIdx === q.correct_option_index;

        if (isAnswered) {
          totalAnsweredRoom++;
          if (isCorrect) totalCorrectRoom++;
        }

        const qLabel = `Q${qIdx + 1}`;
        
        // Preserve intact math formatting and curly braces
        const promptSnippet = cleanLatexText(q.question_text || '');
        const studentNameClean = cleanLatexText(student);

        let choiceStr = '--';
        let resultStr = 'Awaiting';

        if (isAnswered) {
          if (isRevealedForThisQ) {
            const letter = String.fromCharCode(65 + chosenIdx!);
            const optionValue = q.options && q.options[chosenIdx!] 
              ? cleanLatexText(q.options[chosenIdx!]) 
              : '';
            
            // Format as "A. [Option Text]"
            choiceStr = optionValue ? `${letter}. ${optionValue}` : letter;
            
            // Colored status tags
            resultStr = isCorrect 
              ? '\\textcolor{blue}{\\textbf{Correct}}' 
              : '\\textcolor{red}{\\textbf{Incorrect}}';
          } else {
            choiceStr = 'Locked';
            resultStr = 'Hidden';
          }
        }

        const timeStr = response
          ? formatTimeElapsed(
              response.questionShownTimestamp,
              response.lockedAtTimestamp
            )
          : '--';

        latex += `    ${qLabel} & ${promptSnippet} & ${studentNameClean} & ${choiceStr} & ${resultStr} & ${timeStr} \\\\\n`;
      });
      latex += `    \\hline\n`;
    });

    // Compute Total Score
    const totalPossible = questions.length * connectedStudents.length;
    const accuracyPercentage = totalPossible > 0 
      ? ((totalCorrectRoom / totalPossible) * 100).toFixed(1) 
      : '0.0';

    // Summary Row Addition
    latex += `    \\hline\\hline\n`;
    latex += `    \\multicolumn{4}{|r|}{\\textbf{Total Correct Answers Overall:}} & \\textbf{\\textcolor{blue}{${totalCorrectRoom}} / ${totalPossible}} & \\textbf{${accuracyPercentage}\\%} \\\\\n`;
    latex += `    \\hline\n`;

    latex += `  \\end{tabular}\n`;
    latex += `\\end{table}\n\n`;
    latex += `\\end{document}\n`;

    // Copy full standalone document to clipboard
    navigator.clipboard.writeText(latex).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    });
  };

  return (
    <div className="glass-card rounded-3xl p-6 shadow-xl border border-white/20 bg-white/70 font-sans space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/60 pb-3">
        <div>
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            📊 Live Tutor Scoreboard
          </h2>
          <p className="text-xs text-slate-500">
            Private response audit & response time analytics
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* LaTeX Export Button */}
          <button
            onClick={handleExportLatex}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer flex items-center gap-1.5 ${
              copied
                ? 'bg-emerald-600 text-white'
                : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200'
            }`}
          >
            {copied ? '✓ LaTeX Copied!' : '📋 Export LaTeX Code'}
          </button>

          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-200 text-slate-700">
            State: <span className="font-bold text-indigo-600 uppercase">{sessionState}</span>
          </span>
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-indigo-100 text-indigo-700">
            {connectedStudents.length} Active Students
          </span>
        </div>
      </div>

      {questions.length === 0 ? (
        <p className="text-xs text-slate-400 text-center py-6">No session data available yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
                <th className="py-2.5 px-3">#</th>
                <th className="py-2.5 px-3">Question Prompt</th>
                <th className="py-2.5 px-3">Student</th>
                <th className="py-2.5 px-3">Chosen Choice</th>
                <th className="py-2.5 px-3">Result</th>
                <th className="py-2.5 px-3 text-right">Time Elapsed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {questions.map((q, qIdx) => {
                const qResponses = responses.filter((r) => r.questionIndex === qIdx);

                const isRevealedForThisQ =
                  qIdx < currentQuestionIndex ||
                  (qIdx === currentQuestionIndex && sessionState === 'revealed');

                const rowsToRender = connectedStudents.map((student) => {
                  const studentResp = qResponses.find((r) => r.studentName === student);
                  return {
                    student,
                    response: studentResp || null,
                  };
                });

                return rowsToRender.map(({ student, response }) => {
                  const chosenIdx = response?.selectedOptionIndex ?? null;
                  const isAnswered = chosenIdx !== null;
                  const isCorrect = isAnswered && chosenIdx === q.correct_option_index;

                  return (
                    <tr
                      key={`${qIdx}-${student}`}
                      className={`transition-colors ${
                        qIdx === currentQuestionIndex ? 'bg-indigo-50/30 font-semibold' : 'hover:bg-slate-50/50'
                      }`}
                    >
                      {/* Question Index */}
                      <td className="py-3 px-3 font-mono font-bold text-slate-400">
                        Q{qIdx + 1}
                      </td>

                      {/* Question Prompt Snippet */}
                      <td className="py-3 px-3 max-w-xs truncate text-slate-700" title={q.question_text}>
                        {q.question_text}
                      </td>

                      {/* Student Name */}
                      <td className="py-3 px-3 font-semibold text-slate-800">
                        {student}
                      </td>

                      {/* Chosen Answer Option */}
                      <td className="py-3 px-3">
                        {!isAnswered ? (
                          <span className="text-slate-400 italic">No Answer</span>
                        ) : isRevealedForThisQ ? (
                          <span className="font-mono font-bold text-slate-700">
                            {String.fromCharCode(65 + chosenIdx!)}. {q.options?.[chosenIdx!]}
                          </span>
                        ) : (
                          <span className="font-mono font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
                            🔒 Answer Submitted
                          </span>
                        )}
                      </td>

                      {/* Result Badge */}
                      <td className="py-3 px-3">
                        {!isAnswered ? (
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 font-semibold text-[11px]">
                            ⏳ Awaiting...
                          </span>
                        ) : !isRevealedForThisQ ? (
                          <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 font-bold text-[11px] flex items-center gap-1 w-fit">
                            🙈 Hidden until Reveal
                          </span>
                        ) : isCorrect ? (
                          <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-bold text-[11px] flex items-center gap-1 w-fit">
                            ✓ Correct
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-md bg-rose-100 text-rose-800 font-bold text-[11px] flex items-center gap-1 w-fit">
                            ✕ Incorrect
                          </span>
                        )}
                      </td>

                      {/* Elapsed Time */}
                      <td className="py-3 px-3 text-right font-mono font-bold text-indigo-600">
                        {response
                          ? formatTimeElapsed(
                              response.questionShownTimestamp,
                              response.lockedAtTimestamp
                            )
                          : '—'}
                      </td>
                    </tr>
                  );
                });
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};