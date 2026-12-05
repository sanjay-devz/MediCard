import { motion } from 'framer-motion';
import { ChevronDown, Plus, Pencil, Trash2 } from 'lucide-react';

export default function Topbar({
  profiles,
  activeProfileId,
  onSelectProfile,
  onNewProfile,
  onRenameProfile,
  onDeleteProfile,
  saveStatus,
}) {
  const statusStyles = {
    saved: {
      text: 'text-[#2c6d4d]',
      dot: 'bg-[#2fa66c]',
    },
    saving: {
      text: 'text-[#a65f18]',
      dot: 'bg-[#d9822b]',
    },
    warning: {
      text: 'text-[#c91520]',
      dot: 'bg-[#c91520]',
    },
  };

  const currentStatus = statusStyles[saveStatus.state] || statusStyles.saved;

  return (
    <motion.header
      initial={{ y: -12, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className="no-print sticky top-0 z-40 min-h-[74px] bg-white/95 backdrop-blur-md border-b border-[#e6e9f0] flex flex-wrap lg:flex-nowrap items-center justify-between gap-3 px-[4%] xl:px-[max(4%,calc((100%-1220px)/2))] py-2.5"
    >
      <a
        href="#top"
        className="flex items-center gap-3 text-inherit no-underline shrink-0 group"
      >
        <motion.span
          whileHover={{ rotate: 90, scale: 1.05 }}
          transition={{ type: 'spring', stiffness: 320, damping: 20 }}
          className="w-10 h-10 bg-[#c91520] rounded-[11px] grid place-items-center text-white font-display font-bold text-[28px] leading-none shadow-[0_7px_16px_rgba(201,21,32,0.18)]"
          aria-hidden="true"
        >
          +
        </motion.span>
        <span className="flex flex-col gap-0.5">
          <strong className="font-display text-[17px] font-bold tracking-[0.06em] text-[#182331]">
            MEDI<span className="text-[#c91520]">CARD</span>
          </strong>
          <small className="font-mono text-[9px] tracking-[0.11em] text-[#6e7a8c]">
            EMERGENCY ID STUDIO
          </small>
        </span>
      </a>

      <div className="order-3 lg:order-2 w-full lg:w-auto flex items-center justify-start lg:justify-center min-w-0">
        <div
          className="flex items-center gap-1.5 bg-[#f5f7fa] border border-[#e6e9f0] rounded-[10px] p-1 w-full sm:w-auto overflow-x-auto"
          aria-label="Saved card profiles"
        >
          <label className="sr-only" htmlFor="profileSelect">
            Active card profile
          </label>
          <div className="relative flex items-center shrink-0">
            <select
              id="profileSelect"
              title="Switch card profile"
              value={activeProfileId}
              onChange={(e) => onSelectProfile(e.target.value)}
              className="appearance-none border-0 bg-white text-[#182331] text-[11px] font-bold py-1.5 pl-2.5 pr-7 rounded-[7px] max-w-[170px] outline-none cursor-pointer shadow-[0_1px_3px_rgba(24,35,49,0.06)] focus-visible:ring-2 focus-visible:ring-[#c91520]/30"
            >
              {profiles.map((profile) => (
                <option key={profile.id} value={profile.id}>
                  {profile.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="w-3.5 h-3.5 text-[#c91520] pointer-events-none absolute right-2"
              aria-hidden="true"
            />
          </div>

          <button
            type="button"
            onClick={onNewProfile}
            title="Create new card profile"
            className="inline-flex items-center gap-1 border-0 bg-transparent text-[#6e7a8c] text-[10px] font-bold px-2.5 py-1.5 rounded-[7px] transition-colors hover:bg-white hover:text-[#182331] whitespace-nowrap"
          >
            <Plus className="w-3 h-3" aria-hidden="true" />
            New
          </button>

          <button
            type="button"
            onClick={onRenameProfile}
            title="Rename current profile"
            className="inline-flex items-center gap-1 border-0 bg-transparent text-[#6e7a8c] text-[10px] font-bold px-2.5 py-1.5 rounded-[7px] transition-colors hover:bg-white hover:text-[#182331] whitespace-nowrap"
          >
            <Pencil className="w-2.5 h-2.5" aria-hidden="true" />
            Rename
          </button>

          <button
            type="button"
            onClick={onDeleteProfile}
            disabled={profiles.length <= 1}
            title="Delete current profile"
            className="inline-flex items-center gap-1 border-0 bg-transparent text-[#6e7a8c] text-[10px] font-bold px-2.5 py-1.5 rounded-[7px] transition-colors hover:bg-[#fff0f0] hover:text-[#c91520] disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
          >
            <Trash2 className="w-2.5 h-2.5" aria-hidden="true" />
            Delete
          </button>
        </div>
      </div>

      <div className="order-2 lg:order-3 flex items-center gap-3.5 font-mono text-[10px] tracking-[0.04em] shrink-0">
        <span
          role="status"
          aria-live="polite"
          className={`hidden sm:inline-flex items-center transition-colors duration-200 ${currentStatus.text}`}
        >
          <span
            aria-hidden="true"
            className={`inline-block w-[7px] h-[7px] rounded-full mr-2 shrink-0 transition-colors duration-200 ${currentStatus.dot} ${
              saveStatus.state === 'saving' ? 'animate-pulse' : ''
            }`}
          />
          <span>{saveStatus.text}</span>
        </span>
      </div>
    </motion.header>
  );
}
