import { motion } from 'framer-motion';

export default function HeroBanner({ readiness }) {
  const { pct, label } = readiness;
  const radius = 19;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (pct / 100) * circumference;

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="no-print relative my-6 px-5 py-6 md:px-9 md:py-7 rounded-[20px] overflow-hidden bg-gradient-to-br from-[#a90f19] via-[#cf1722] to-[#e23b44] text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-[0_18px_35px_rgba(184,23,34,0.14)]"
    >
      {/* Decorative concentric rings */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute w-[340px] h-[340px] border border-white/15 rounded-full right-[12%] -top-[180px] shadow-[0_0_0_34px_rgba(255,255,255,0.045),0_0_0_70px_rgba(255,255,255,0.03)]"
      />

      <div className="relative z-10">
        <div className="font-mono text-[10px] tracking-[0.14em] text-[#ffd5d7] flex items-center gap-2.5">
          <span aria-hidden="true" className="w-[18px] h-[2px] bg-white inline-block" />
          INTERACTIVE EMERGENCY IDENTITY BUILDER
        </div>

        <h1 className="font-display text-[clamp(24px,3vw,36px)] leading-[1.1] tracking-[-0.03em] mt-2.5 mb-2 font-bold">
          Be prepared, <em className="not-italic text-[#ffd4d6]">stay protected.</em>
        </h1>

        <p className="text-[12.5px] leading-[1.6] text-[#ffe7e8] max-w-[540px] font-medium">
          Customize your wallet card with live 3D preview, medical flags,
          age calculation, multiple profiles, PDF download, and home-printer cut sheets.
        </p>
      </div>

      <div className="relative z-10 flex items-center w-full md:w-auto shrink-0">
        <div className="flex items-center gap-3.5 bg-white/15 border border-white/30 backdrop-blur-md rounded-[14px] px-4 py-3 w-full md:w-auto">
          <div className="relative w-12 h-12 grid place-items-center shrink-0">
            <svg className="w-12 h-12 -rotate-90" viewBox="0 0 46 46" aria-hidden="true">
              <circle
                cx="23"
                cy="23"
                r={radius}
                fill="none"
                stroke="rgba(255,255,255,0.24)"
                strokeWidth="4"
              />
              <motion.circle
                cx="23"
                cy="23"
                r={radius}
                fill="none"
                stroke="#ffffff"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              />
            </svg>
            <span className="absolute font-mono font-bold text-[10px] leading-none text-white">
              {pct}%
            </span>
          </div>

          <div>
            <small className="block font-mono text-[8.5px] tracking-[0.1em] text-[#ffd9db]">
              CARD READINESS
            </small>
            <motion.strong
              key={label}
              initial={{ opacity: 0, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="block font-display text-[14px] font-bold mt-0.5 text-white"
            >
              {label}
            </motion.strong>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
