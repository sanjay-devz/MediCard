import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export default function ConfirmModal({ modalState, onCancel, onConfirm }) {
  const confirmBtnRef = useRef(null);

  useEffect(() => {
    if (!modalState.open) return undefined;
    requestAnimationFrame(() => confirmBtnRef.current?.focus());

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onCancel();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [modalState.open, onCancel]);

  return (
    <AnimatePresence>
      {modalState.open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="confirmModalTitle"
          aria-describedby="confirmModalDesc"
          onClick={(e) => {
            if (e.target === e.currentTarget) onCancel();
          }}
          className="no-print fixed inset-0 bg-[#101721]/60 backdrop-blur-xs grid place-items-center p-4 z-[120]"
        >
          <motion.div
            initial={{ scale: 0.94, opacity: 0, y: 8 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 6 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className="w-full max-w-[400px] bg-white rounded-[18px] p-6 text-center shadow-[0_24px_60px_rgba(0,0,0,0.26)] border border-[#e6e9f0]"
          >
            <div
              aria-hidden="true"
              className="w-[46px] h-[46px] mx-auto mb-3 rounded-full bg-[#fff0f0] text-[#c91520] border border-[#f2c5c7] grid place-items-center font-display font-bold text-[22px] leading-none"
            >
              !
            </div>
            <h3 id="confirmModalTitle" className="font-display text-[17px] font-bold text-[#182331]">
              {modalState.title}
            </h3>
            <p id="confirmModalDesc" className="text-[12px] leading-[1.55] text-[#6e7a8c] mt-2">
              {modalState.message}
            </p>
            <div className="flex justify-center gap-2.5 mt-5">
              <button
                type="button"
                onClick={onCancel}
                className="flex-1 border border-[#d8dee8] bg-white hover:bg-[#f5f7fa] text-[#182331] rounded-[8px] py-2.5 px-4 text-[11px] font-bold transition-colors"
              >
                Cancel
              </button>
              <button
                ref={confirmBtnRef}
                type="button"
                onClick={onConfirm}
                className="flex-1 border-0 bg-[#c91520] hover:bg-[#a90f19] text-white rounded-[8px] py-2.5 px-4 text-[11px] font-bold transition-colors"
              >
                {modalState.confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
