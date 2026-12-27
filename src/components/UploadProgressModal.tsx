import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  X,
} from 'lucide-react';
import type { ConsoleLine, FlashStatus } from '../types/ide';

interface UploadProgressModalProps {
  open: boolean;
  status: FlashStatus;
  boardName: string;
  portName: string;
  consoleLines: ConsoleLine[];
  onClose: () => void;
}

export const UploadProgressModal: React.FC<UploadProgressModalProps> = ({
  open,
  status,
  boardName,
  portName,
  consoleLines,
  onClose,
}) => {
  const [logsExpanded, setLogsExpanded] = useState(true);
  const [copied, setCopied] = useState(false);
  const [progressDeg, setProgressDeg] = useState(25);
  const logEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    if (status === 'Compiling') {
      setProgressDeg(90);
    } else if (status === 'Uploading') {
      setProgressDeg(160);
    } else if (status === 'Success') {
      setProgressDeg(360);
    }
  }, [open, status]);

  useEffect(() => {
    if (!open || (status !== 'Compiling' && status !== 'Uploading')) return;
    const timer = window.setInterval(() => {
      setProgressDeg((prev) => (prev >= 325 ? 35 : prev + 14));
    }, 180);
    return () => window.clearInterval(timer);
  }, [open, status]);

  useEffect(() => {
    if (open && logsExpanded) {
      logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [open, logsExpanded, consoleLines]);

  if (!open) return null;

  const isBusy = status === 'Compiling' || status === 'Uploading';
  const isSuccess = status === 'Success';
  const isError = status === 'Error';

  const headerTitle =
    status === 'Compiling'
      ? 'Checking Code...'
      : status === 'Uploading'
      ? 'Uploading...'
      : isSuccess
      ? 'Upload Complete!'
      : isError
      ? 'Upload Failed'
      : 'Ready';

  const statusText =
    status === 'Compiling'
      ? `Preparing your program for ${boardName}...`
      : status === 'Uploading'
      ? `Upload in progress${portName ? ` (${portName})` : ''}`
      : isSuccess
      ? `Your program is now running on ${boardName}!`
      : isError
      ? 'Something went wrong — check the cable or details below'
      : 'Waiting to start';

  const handleCopyLogs = async () => {
    const text = consoleLines.map((l) => l.text).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="pb-upload-backdrop" onClick={isBusy ? undefined : onClose}>
      <div
        className="pb-upload-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={headerTitle}
      >
        <div
          className={`pb-upload-header ${
            isError ? 'error' : isSuccess ? 'success' : 'uploading'
          }`}
        >
          <span>{headerTitle}</span>
          <button
            type="button"
            className="pb-upload-close"
            onClick={onClose}
            aria-label="Close upload dialog"
          >
            <X size={15} />
          </button>
        </div>

        <div className="pb-upload-hero">
          <div className="pb-radar-wrap" aria-hidden="true">
            {isSuccess ? (
              <div className="pb-status-circle success">
                <CheckCircle2 size={44} />
              </div>
            ) : isError ? (
              <div className="pb-status-circle error">
                <AlertTriangle size={40} />
              </div>
            ) : (
              <div
                className="pb-radar-disc"
                style={{
                  background: `conic-gradient(from -90deg, rgba(59, 130, 246, 0.55) 0deg ${progressDeg}deg, rgba(148, 163, 184, 0.14) ${progressDeg}deg 360deg)`,
                }}
              >
                <div className="pb-radar-rings" />
              </div>
            )}
          </div>

          <button
            type="button"
            className="pb-upload-status-row"
            onClick={() => setLogsExpanded((prev) => !prev)}
            title={logsExpanded ? 'Hide details' : 'Show details'}
          >
            <span>{statusText}</span>
            {logsExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        </div>

        {logsExpanded && (
          <div className="pb-upload-logs-wrap">
            <div className="pb-upload-logs">
              {consoleLines.length === 0 ? (
                <div className="pb-upload-log-empty">Connecting to {boardName}...</div>
              ) : (
                consoleLines.slice(-60).map((line) => (
                  <div
                    key={line.id}
                    className={`pb-upload-log-line ${
                      line.stream === 'stderr' ? 'err' : ''
                    }`}
                  >
                    {line.text}
                  </div>
                ))
              )}
              <div ref={logEndRef} />
            </div>
            <button
              type="button"
              className="pb-upload-copy-btn"
              onClick={handleCopyLogs}
              title="Copy upload logs"
              aria-label="Copy upload logs"
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
