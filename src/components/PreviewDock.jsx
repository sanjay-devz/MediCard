import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Download, Printer, Check, RotateCw } from 'lucide-react';
import WalletCard3D from './WalletCard3D';

export default function PreviewDock({
  profile,
  formattedAge,
  side,
  onSelectSide,
  onFlipSide,
  printMode,
  onChangePrintMode,
  onDownloadPdf,
  onPrint,
  promptState,
  onSubmitPrompt,
  onCancelPrompt,
  toastMessage,
}) {
  const [promptValue, setPromptValue] = useState('');
  const promptInputRef = useRef(null);
  const frontBtnRef = useRef(null);
  const backBtnRef = useRef(null);

  useEffect(() => {
    if (promptState.open) {
      setPromptValue(promptState.initialValue || '');
      requestAnimationFrame(() => {
        promptInputRef.current?.focus();
        promptInputRef.current?.select();
      });
    }
  }, [promptState.open, promptState.initialValue]);

  const handlePromptSubmit = () => {
    const trimmed = promptValue.trim();
    if (!trimmed) {
      promptInputRef.current?.focus();
      return;
    }
    onSubmitPrompt(trimmed);
  };

  return (
    <motion.aside
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
      className="print-preview-col lg:sticky lg:top-[94px]"
      aria-labelledby="previewHeading"
    >
      <div className="print-preview-panel bg-white border border-[#e6e9f0] rounded-[18px] p-4 sm:p-5 shadow-[0_8px_28px_rgba(24,35,49,0.03)]">
        <div className="no-print flex items-center justify-between gap-2.5 mb-3.5">
          <div>
            <span className="font-mono text-[9px] tracking-[0.14em] text-[#c91520]">
              LIVE 3D PREVIEW
            </span>
            <h2
              id="previewHeading"
              className="font-display text-[20px] font-bold tracking-[-0.02em] mt-0.5 text-[#182331]"
            >
              Wallet Card
            </h2>
          </div>

          <span className="inline-flex items-center font-mono text-[9px] text-[#2c6d4d] bg-[#e8f7ef] px-2.5 py-1.5 rounded-full tracking-[0.05em] whitespace-nowrap">
            <span
              aria-hidden="true"
              className="inline-block w-[7px] h-[7px] bg-[#2fa66c] rounded-full mr-1.5 shrink-0"
            />
            <AnimatePresence mode="wait">
              <motion.span
                key={side}
                initial={{ opacity: 0, y: -3 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 3 }}
                transition={{ duration: 0.15 }}
              >
                {side === 'back' ? 'BACK SIDE' : 'FRONT SIDE'}
              </motion.span>
            </AnimatePresence>
          </span>
        </div>

        {/* Visible only in print sheet mode */}
        <div className="print-sheet-header hidden" aria-hidden="true">
          <strong className="block text-[11pt] text-[#182331]">
            MEDICARD — WALLET EMERGENCY ID (85.6 × 54 MM EACH)
          </strong>
          <span className="block text-[8.5pt] text-[#6e7a8c] mt-[2mm]">
            Cut along dashed borders and fold or laminate back-to-back
          </span>
        </div>

        <WalletCard3D
          profile={profile}
          formattedAge={formattedAge}
          side={side}
          onFlip={onFlipSide}
        />

        {/* Side Controls */}
        <div className="no-print flex items-center justify-between gap-2 flex-wrap">
          <div
            className="flex gap-1 bg-[#f2f4f8] rounded-[9px] p-[3px]"
            role="group"
            aria-label="Card side"
          >
            {[
              { id: 'front', label: '01 Front', ref: frontBtnRef },
              { id: 'back', label: '02 Back', ref: backBtnRef },
            ].map((item) => {
              const active = side === item.id;
              return (
                <button
                  key={item.id}
                  ref={item.ref}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectSide(item.id)}
                  onKeyDown={(e) => {
                    if (item.id === 'front' && e.key === 'ArrowRight') {
                      e.preventDefault();
                      onSelectSide('back');
                      backBtnRef.current?.focus();
                    } else if (item.id === 'back' && e.key === 'ArrowLeft') {
                      e.preventDefault();
                      onSelectSide('front');
                      frontBtnRef.current?.focus();
                    }
                  }}
                  className={`relative border-0 px-3.5 py-[7px] rounded-[7px] text-[11px] font-bold transition-colors ${
                    active ? 'text-[#c91520]' : 'text-[#6e7a8c] hover:text-[#182331]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="sideSwitchPill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 bg-white rounded-[7px] shadow-[0_2px_7px_rgba(24,35,49,0.07)]"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onFlipSide}
            className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold text-[#6e7a8c] hover:text-[#c91520] px-2.5 py-1.5 rounded-lg hover:bg-[#fff0f0]/60 transition-colors"
          >
            <RotateCw className="w-3 h-3" aria-hidden="true" />
            Flip card
          </button>
        </div>

        {/* Export & Print Dock */}
        <div className="no-print mt-3.5 pt-3.5 border-t border-[#e6e9f0]">
          <div className="flex items-center justify-between gap-2.5 mb-2.5">
            <label
              htmlFor="printModeSelect"
              className="font-mono text-[9px] tracking-[0.08em] text-[#6e7a8c]"
            >
              PDF / PRINT LAYOUT
            </label>
            <div className="relative flex items-center">
              <select
                id="printModeSelect"
                value={printMode}
                onChange={(e) => onChangePrintMode(e.target.value)}
                className="appearance-none border border-[#e6e9f0] bg-[#fbfcfd] text-[#182331] text-[10px] font-bold py-1.5 pl-2.5 pr-7 rounded-[7px] outline-none cursor-pointer focus-visible:border-[#c91520]"
              >
                <option value="sheet">Home Printer (Cut-Out Sheet)</option>
                <option value="card">Exact Card Size (85.6 × 54 mm)</option>
              </select>
              <ChevronDown
                className="w-3.5 h-3.5 text-[#c91520] pointer-events-none absolute right-2"
                aria-hidden="true"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 items-stretch">
            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.98 }}
              onClick={onDownloadPdf}
              className="flex-[1.5] inline-flex items-center justify-center gap-2 border-0 rounded-[9px] px-3.5 py-3 bg-[#c91520] hover:bg-[#a90f19] text-white text-[11px] font-extrabold tracking-[0.06em] shadow-[0_8px_18px_rgba(201,21,32,0.18)] transition-colors"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              DOWNLOAD PDF
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={onPrint}
              className="flex-[0.9] inline-flex items-center justify-center gap-1.5 border border-[#ebc2c4] rounded-[9px] bg-[#fff9f9] hover:bg-[#fff0f0] text-[#c91520] px-3 py-2.5 text-[11px] font-bold transition-colors"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              Print Card
            </motion.button>
          </div>
        </div>

        {/* Inline Prompt Bar */}
        <AnimatePresence>
          {promptState.open && (
            <motion.div
              initial={{ opacity: 0, height: 0, marginTop: 0 }}
              animate={{ opacity: 1, height: 'auto', marginTop: 10 }}
              exit={{ opacity: 0, height: 0, marginTop: 0 }}
              transition={{ duration: 0.2 }}
              role="dialog"
              aria-labelledby="promptTitle"
              className="no-print overflow-hidden"
            >
              <div className="px-3 py-2.5 rounded-[10px] bg-[#fff0f0] border border-[#f0c5c7] flex flex-col gap-2 text-[11px] font-semibold">
                <label id="promptTitle" htmlFor="promptInput" className="text-[#182331]">
                  {promptState.title}
                </label>
                <div className="flex gap-1.5">
                  <input
                    ref={promptInputRef}
                    id="promptInput"
                    type="text"
                    maxLength={24}
                    value={promptValue}
                    onChange={(e) => setPromptValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handlePromptSubmit();
                      } else if (e.key === 'Escape') {
                        e.preventDefault();
                        onCancelPrompt();
                      }
                    }}
                    placeholder="Enter profile name"
                    className="flex-1 min-w-0 border border-[#e0babc] bg-white rounded-[7px] px-2.5 py-1.5 text-[11px] font-medium outline-none focus:border-[#c91520]"
                  />
                  <button
                    type="button"
                    onClick={handlePromptSubmit}
                    className="border-0 bg-[#c91520] hover:bg-[#a90f19] text-white rounded-[7px] px-3 py-1.5 text-[10px] font-bold transition-colors"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={onCancelPrompt}
                    className="border border-[#d8dee8] bg-white hover:bg-[#f5f7fa] text-[#182331] rounded-[7px] px-3 py-1.5 text-[10px] font-bold transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Action Toast */}
        <AnimatePresence>
          {toastMessage && (
            <motion.p
              key={toastMessage}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2 }}
              role="status"
              aria-live="polite"
              className="no-print mt-2.5 px-3 py-2 rounded-[8px] bg-[#e8f7ef] text-[#2c6d4d] text-[10.5px] font-bold"
            >
              {toastMessage}
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      {/* Privacy Card */}
      <div className="no-print flex gap-3 items-center mt-3 px-3.5 py-3 bg-white border border-[#f2d9da] rounded-[12px]">
        <span
          aria-hidden="true"
          className="w-[26px] h-[26px] grid place-items-center shrink-0 rounded-full bg-[#fff0f0] text-[#c91520]"
        >
          <Check className="w-3.5 h-3.5 stroke-[2.75]" />
        </span>
        <div>
          <strong className="text-[11px] font-bold text-[#182331]">Private &amp; offline-ready</strong>
          <p className="text-[10px] text-[#6e7a8c] mt-0.5 leading-[1.45]">
            All profiles, photos, and notes stay strictly in this browser&apos;s
            local storage — nothing is sent to any server.
          </p>
        </div>
      </div>
    </motion.aside>
  );
}
