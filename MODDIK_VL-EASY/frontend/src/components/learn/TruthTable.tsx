"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, XCircle, RotateCcw, Sparkles } from "lucide-react";
import NeonButton from "@/components/ui/NeonButton";

interface TruthTableRow {
  inputs: number[];
  expectedOutputs: number[];
  userOutputs: (number | null)[];
}

const initialRows: TruthTableRow[] = [
  { inputs: [0, 0], expectedOutputs: [0, 0], userOutputs: [null, null] },
  { inputs: [0, 1], expectedOutputs: [1, 0], userOutputs: [null, null] },
  { inputs: [1, 0], expectedOutputs: [1, 0], userOutputs: [null, null] },
  { inputs: [1, 1], expectedOutputs: [0, 1], userOutputs: [null, null] },
];

export default function TruthTable() {
  const [rows, setRows] = useState<TruthTableRow[]>(initialRows);
  const [verified, setVerified] = useState(false);
  const [score, setScore] = useState<number | null>(null);

  const inputLabels = ["A", "B"];
  const outputLabels = ["Sum", "Carry"];

  const handleOutputChange = (rowIdx: number, outIdx: number) => {
    if (verified) return;
    const newRows = [...rows];
    const current = newRows[rowIdx].userOutputs[outIdx];
    newRows[rowIdx].userOutputs[outIdx] = current === null ? 0 : current === 0 ? 1 : null;
    setRows(newRows);
    setVerified(false);
    setScore(null);
  };

  const handleVerify = () => {
    let correct = 0;
    let total = 0;
    rows.forEach((row) => {
      row.expectedOutputs.forEach((expected, i) => {
        total++;
        if (row.userOutputs[i] === expected) correct++;
      });
    });
    setScore(Math.round((correct / total) * 100));
    setVerified(true);
  };

  const handleReset = () => {
    setRows(initialRows.map(r => ({ ...r, userOutputs: [null, null] })));
    setVerified(false);
    setScore(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-gray-900">Half Adder Truth Table</h3>
          <p className="text-[11px] text-gray-500">Click output cells to toggle between 0 and 1</p>
        </div>
        {score !== null && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg ${
              score === 100 ? "bg-emerald-50 text-emerald-600 border border-emerald-200" : "bg-orange-50 text-orange-600 border border-orange-200"
            }`}
          >
            {score === 100 ? <Sparkles className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
            <span className="text-xs font-bold">{score}% Correct</span>
          </motion.div>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              <th colSpan={inputLabels.length} className="px-4 py-2 text-[10px] font-bold text-primary uppercase tracking-widest border-r border-gray-200">
                Inputs
              </th>
              <th colSpan={outputLabels.length} className="px-4 py-2 text-[10px] font-bold text-accent uppercase tracking-widest">
                Outputs (Your Answer)
              </th>
            </tr>
            <tr className="border-b border-gray-200 bg-gray-50">
              {inputLabels.map((label) => (
                <th key={label} className="px-4 py-2 text-xs font-semibold text-gray-700">
                  {label}
                </th>
              ))}
              {outputLabels.map((label, i) => (
                <th key={label} className={`px-4 py-2 text-xs font-semibold text-gray-700 ${i === 0 ? "border-l border-gray-200" : ""}`}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIdx) => (
              <motion.tr
                key={rowIdx}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: rowIdx * 0.05 }}
                className="border-b border-gray-100 last:border-0"
              >
                {row.inputs.map((val, i) => (
                  <td key={i} className="px-4 py-3 text-center">
                    <span className="text-sm font-mono font-bold text-primary">{val}</span>
                  </td>
                ))}
                {row.userOutputs.map((val, outIdx) => {
                  const isCorrect = verified && val === row.expectedOutputs[outIdx];
                  const isWrong = verified && val !== null && val !== row.expectedOutputs[outIdx];

                  return (
                    <td key={outIdx} className={`px-4 py-3 text-center ${outIdx === 0 ? "border-l border-gray-200" : ""}`}>
                      <motion.button
                        whileHover={!verified ? { scale: 1.1 } : undefined}
                        whileTap={!verified ? { scale: 0.9 } : undefined}
                        onClick={() => handleOutputChange(rowIdx, outIdx)}
                        className={`
                          w-10 h-10 rounded-lg font-mono font-bold text-sm transition-all cursor-pointer
                          ${val === null
                            ? "bg-gray-50 text-gray-400 border border-dashed border-gray-300"
                            : isCorrect
                              ? "bg-emerald-50 text-emerald-600 border border-emerald-300"
                              : isWrong
                                ? "bg-red-50 text-red-600 border border-red-300"
                                : "bg-violet-50 text-accent border border-violet-300"
                          }
                        `}
                      >
                        {val === null ? "?" : val}
                        {isCorrect && <CheckCircle2 className="w-3 h-3 absolute -top-1 -right-1 text-emerald-600" />}
                      </motion.button>
                    </td>
                  );
                })}
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-3">
        <NeonButton variant="primary" onClick={handleVerify}>
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            Verify Answers
          </span>
        </NeonButton>
        <NeonButton variant="secondary" onClick={handleReset}>
          <span className="flex items-center gap-2">
            <RotateCcw className="w-4 h-4" />
            Reset
          </span>
        </NeonButton>
      </div>

      {/* Hint */}
      {verified && score !== null && score < 100 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 rounded-xl bg-orange-50 border border-orange-200"
        >
          <p className="text-xs text-orange-700">
            <strong>Hint:</strong> Remember that for a half adder, Sum = A XOR B, and Carry = A AND B.
            Try applying these operations to each input combination.
          </p>
        </motion.div>
      )}
    </div>
  );
}
