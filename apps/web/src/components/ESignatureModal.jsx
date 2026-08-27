import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { CheckCircle, Eraser, PenLine } from 'lucide-react';

/**
 * ESignatureModal
 *
 * Props:
 *   open        {boolean}  — controls modal visibility
 *   onClose     {function} — called when the modal should close
 *   onSign      {function} — called with (signatureDataUrl: string) on confirm
 *   documentName {string}  — displayed in the header for context
 */
const ESignatureModal = ({ open, onClose, onSign, documentName }) => {
  const canvasRef         = useRef(null);
  const [drawing, setDrawing]     = useState(false);
  const [isEmpty, setIsEmpty]     = useState(true);
  const [confirmed, setConfirmed] = useState(false);
  const [signedAt, setSignedAt]   = useState(null);
  const lastPos = useRef(null);

  // Reset state whenever the modal opens
  useEffect(() => {
    if (open) {
      setDrawing(false);
      setIsEmpty(true);
      setConfirmed(false);
      setSignedAt(null);
      // Clear canvas after next paint so the DOM is ready
      requestAnimationFrame(() => {
        const canvas = canvasRef.current;
        if (canvas) {
          const ctx = canvas.getContext('2d');
          ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
      });
    }
  }, [open]);

  // ── Pointer helpers (mouse + touch) ────────────────────────────────────────
  const getPos = (e, canvas) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width  / rect.width;
    const scaleY = canvas.height / rect.height;
    if (e.touches) {
      const t = e.touches[0];
      return { x: (t.clientX - rect.left) * scaleX, y: (t.clientY - rect.top) * scaleY };
    }
    return { x: (e.clientX - rect.left) * scaleX, y: (e.clientY - rect.top) * scaleY };
  };

  const startDraw = useCallback((e) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    setDrawing(true);
    setIsEmpty(false);
    lastPos.current = getPos(e, canvas);
  }, []);

  const draw = useCallback((e) => {
    e.preventDefault();
    if (!drawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx  = canvas.getContext('2d');
    const pos  = getPos(e, canvas);
    ctx.beginPath();
    ctx.moveTo(lastPos.current.x, lastPos.current.y);
    ctx.lineTo(pos.x, pos.y);
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth   = 2.5;
    ctx.lineCap     = 'round';
    ctx.lineJoin    = 'round';
    ctx.stroke();
    lastPos.current = pos;
  }, [drawing]);

  const endDraw = useCallback((e) => {
    e.preventDefault();
    setDrawing(false);
    lastPos.current = null;
  }, []);

  // ── Actions ─────────────────────────────────────────────────────────────────
  const handleClear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setIsEmpty(true);
  };

  const handleConfirm = () => {
    const canvas = canvasRef.current;
    if (!canvas || isEmpty) return;
    const dataUrl = canvas.toDataURL('image/png');
    const now = new Date();
    setSignedAt(now);
    setConfirmed(true);
    onSign(dataUrl, now.toISOString());
  };

  const handleClose = () => {
    setConfirmed(false);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) handleClose(); }}>
      <DialogContent className="sm:max-w-[540px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PenLine size={20} className="text-[#1400FF]" />
            Signature électronique
          </DialogTitle>
          {documentName && (
            <DialogDescription>
              Document : <span className="font-medium text-foreground">{documentName}</span>
            </DialogDescription>
          )}
        </DialogHeader>

        {confirmed ? (
          /* ── Confirmation screen ── */
          <div className="flex flex-col items-center gap-4 py-6 text-center">
            <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
              <CheckCircle size={36} className="text-green-600" />
            </div>
            <div>
              <p className="font-semibold text-lg text-foreground">Document signé</p>
              {signedAt && (
                <p className="text-sm text-muted-foreground mt-1">
                  Signé le{' '}
                  {signedAt.toLocaleDateString('fr-FR', {
                    day: '2-digit', month: 'long', year: 'numeric',
                  })}{' '}
                  à{' '}
                  {signedAt.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                </p>
              )}
            </div>
            <Button onClick={handleClose} className="mt-2 bg-[#1400FF] hover:bg-[#a02020]">
              Fermer
            </Button>
          </div>
        ) : (
          /* ── Signature pad ── */
          <>
            <div className="mt-2">
              <p className="text-xs text-muted-foreground mb-2">
                Dessinez votre signature dans la zone ci-dessous&nbsp;:
              </p>
              <div className="rounded-xl border-2 border-dashed border-border bg-slate-50 overflow-hidden touch-none">
                <canvas
                  ref={canvasRef}
                  width={460}
                  height={180}
                  className="w-full cursor-crosshair"
                  style={{ display: 'block' }}
                  onMouseDown={startDraw}
                  onMouseMove={draw}
                  onMouseUp={endDraw}
                  onMouseLeave={endDraw}
                  onTouchStart={startDraw}
                  onTouchMove={draw}
                  onTouchEnd={endDraw}
                />
              </div>
              {isEmpty && (
                <p className="text-xs text-muted-foreground/70 text-center mt-1 italic">
                  La zone est vide — tracez votre signature
                </p>
              )}
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                variant="outline"
                onClick={handleClear}
                disabled={isEmpty}
                className="gap-2"
              >
                <Eraser size={14} /> Effacer
              </Button>
              <Button
                onClick={handleConfirm}
                disabled={isEmpty}
                className="gap-2 bg-[#1400FF] hover:bg-[#a02020]"
              >
                <CheckCircle size={14} /> Confirmer la signature
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ESignatureModal;
