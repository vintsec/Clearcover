/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Upload, CheckCircle2, AlertTriangle, X, FileText } from 'lucide-react';
import { extractPdfForCase, IndexedPageChunk } from '../utils/pdfExtractor';

export interface ModalUploadPayload {
  chunks: IndexedPageChunk[];
  trailLines: string[];
  scannedPagesNote?: string;
}

interface ModalDocumentUploaderProps {
  caseDraftId: string;
  category: string;
  buttonLabel: string;
  currentValue: string;
  onChangeValue: (val: string) => void;
  onExtracted: (payload: ModalUploadPayload) => void;
}

export const ModalDocumentUploader: React.FC<ModalDocumentUploaderProps> = ({
  caseDraftId,
  category,
  buttonLabel,
  currentValue,
  onChangeValue,
  onExtracted
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [textInput, setTextInput] = useState('');
  const [fileName, setFileName] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [lastIndexedSummary, setLastIndexedSummary] = useState<{
    fileName: string;
    totalPages: number;
    scannedCount: number;
    topics: string[];
  } | null>(null);

  const handleProcess = async (file?: File | null) => {
    setIsProcessing(true);
    setStatusMsg('Extracting document pages...');

    try {
      const result = await extractPdfForCase({
        file,
        textPayload: textInput || currentValue,
        caseId: caseDraftId,
        category,
        onProgress: (p, s) => setStatusMsg(`${s} (${p}%)`)
      });

      const fName = fileName || file?.name || 'document.pdf';
      const trailLines = [
        `- Indexed ${category} (${fName}): ${result.totalExtractedPages} pages extracted. Topics: ${result.detectedTopics?.join(', ') || 'General'}.`
      ];

      let scannedPagesNote: string | undefined;
      if (result.scannedPages.length > 0) {
        scannedPagesNote = `Pages ${result.scannedPages.join(', ')} in ${category} appeared low-text or scanned.`;
      }

      onExtracted({
        chunks: result.chunks,
        trailLines,
        scannedPagesNote
      });

      setLastIndexedSummary({
        fileName: fName,
        totalPages: result.totalExtractedPages,
        scannedCount: result.scannedPages.length,
        topics: result.detectedTopics || ['Core Policy Wording']
      });

      // Set clean structured summary instead of raw header snippet
      const structuredSummary = `[Indexed: ${fName}] ${result.totalExtractedPages} pages. Topics detected: ${result.detectedTopics?.join(', ') || 'General'}. Note: Wording rules apply alongside individual Policy Schedule terms & waiting-period continuity.`;
      onChangeValue(structuredSummary);

      setIsProcessing(false);
      setIsOpen(false);
      setTextInput('');
      setFileName('');
    } catch (err) {
      console.warn('Extraction error:', err);
      setIsProcessing(false);
      setStatusMsg('Extraction failed. Using text fallback.');
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <label className="block font-semibold text-slate-700">{category}</label>
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 text-[11px] font-semibold flex items-center gap-1 transition"
        >
          <Upload className="w-3.5 h-3.5" /> {buttonLabel}
        </button>
      </div>

      <textarea
        rows={2}
        value={currentValue}
        onChange={e => onChangeValue(e.target.value)}
        placeholder={`Enter or upload ${category.toLowerCase()} summary/clauses...`}
        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-mono"
      />

      {lastIndexedSummary && (
        <div className="p-2.5 rounded-xl bg-teal-50 border border-teal-200 text-xs text-teal-900 space-y-1">
          <div className="flex items-center gap-1.5 font-bold">
            <CheckCircle2 className="w-4 h-4 text-teal-700" />
            <span>Document Indexed Successfully</span>
          </div>
          <p className="text-[11px] text-teal-800">
            <strong>{lastIndexedSummary.fileName}</strong> • {lastIndexedSummary.totalPages} pages processed ({lastIndexedSummary.scannedCount} low-text/scanned).
          </p>
          <p className="text-[10px] text-teal-700">
            Detected: {lastIndexedSummary.topics.join(' • ')}
          </p>
        </div>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-60 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="font-bold text-slate-900 text-sm">Upload {category}</h4>
              <button onClick={() => setIsOpen(false)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Select File (.pdf, .txt)</label>
                <input
                  type="file"
                  accept=".pdf,.txt,.doc,.docx"
                  onChange={e => {
                    if (e.target.files && e.target.files[0]) {
                      setFileName(e.target.files[0].name);
                      handleProcess(e.target.files[0]);
                    }
                  }}
                  className="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-teal-50 file:text-teal-700 hover:file:bg-teal-100"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Or Paste Text / Excerpts</label>
                <textarea
                  rows={4}
                  value={textInput}
                  onChange={e => setTextInput(e.target.value)}
                  placeholder="Paste policy text or clauses here..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono text-xs"
                />
              </div>

              {isProcessing && (
                <div className="text-teal-700 font-medium flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-teal-600 animate-ping"></span>
                  {statusMsg}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-1.5 rounded-xl border border-slate-300 text-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleProcess()}
                  disabled={isProcessing}
                  className="px-3 py-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold flex items-center gap-1"
                >
                  <FileText className="w-4 h-4" /> Process & Index
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
