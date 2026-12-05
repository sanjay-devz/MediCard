import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useSpring, useTransform } from 'framer-motion';
import { getDialableHref } from '../utils/medicard';

export default function WalletCard3D({ profile, formattedAge, side, onFlip }) {
  const stageRef = useRef(null);
  const pointerMovedRef = useRef(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0, glareX: 50, glareY: 50, active: false });

  const isBack = side === 'back';

  const flipY = useSpring(isBack ? 180 : 0, { stiffness: 190, damping: 22, mass: 0.9 });
  const tiltY = useSpring(0, { stiffness: 360, damping: 30, mass: 0.5 });
  const tiltX = useSpring(0, { stiffness: 360, damping: 30, mass: 0.5 });

  useEffect(() => {
    flipY.set(isBack ? 180 : 0);
  }, [isBack, flipY]);

  useEffect(() => {
    tiltY.set(tilt.y);
    tiltX.set(tilt.x);
  }, [tilt.x, tilt.y, tiltX, tiltY]);

  const combinedRotateY = useTransform([flipY, tiltY], ([f, t]) => f + t);
  const frontVisibility = useTransform(flipY, (v) => (v >= 90 ? 'hidden' : 'visible'));
  const backVisibility = useTransform(flipY, (v) => (v < 90 ? 'hidden' : 'visible'));

  const fullName = (profile.fullName || '').trim().toUpperCase() || 'YOUR NAME';
  const bloodGroup = profile.bloodGroup || '--';
  const allergies = (profile.allergies || '').trim() || 'None specified';
  const notes = (profile.notes || '').trim() || 'None specified';
  const hasPhoto = Boolean(profile.photo && profile.photo.startsWith('data:image/'));

  const contact1Name = (profile.contact1 || '').trim().toUpperCase() || 'CONTACT ONE';
  const contact1Rel = (profile.relation1 || '').trim() || 'Relationship';
  const contact1Phone = (profile.phone1 || '').trim();
  const contact1Href = getDialableHref(contact1Phone);

  const contact2Name = (profile.contact2 || '').trim().toUpperCase() || 'CONTACT TWO';
  const contact2Rel = (profile.relation2 || '').trim() || 'Relationship';
  const contact2Phone = (profile.phone2 || '').trim();
  const contact2Href = getDialableHref(contact2Phone);

  const handlePointerMove = (e) => {
    if (e.pointerType !== 'mouse' || !stageRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const rect = stageRef.current.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / rect.width;
    const ry = (e.clientY - rect.top) / rect.height;

    setTilt({
      x: -(ry - 0.5) * 8,
      y: (rx - 0.5) * 8,
      glareX: Math.round(rx * 100),
      glareY: Math.round(ry * 100),
      active: true,
    });
  };

  const handlePointerLeave = () => {
    setTilt({ x: 0, y: 0, glareX: 50, glareY: 50, active: false });
  };

  const handleClick = (e) => {
    if (e.target.closest('a.card-phone')) return;
    if (pointerMovedRef.current && window.getSelection && window.getSelection().toString()) return;
    onFlip();
  };

  const handleKeyDown = (e) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onFlip();
    }
  };

  return (
    <div
      ref={stageRef}
      id="stage"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="card-stage w-full max-w-[540px] lg:max-w-none mx-auto mb-3.5"
    >
      <motion.div
        id="card3d"
        role="button"
        tabIndex={0}
        onPointerDown={() => {
          pointerMovedRef.current = false;
        }}
        onPointerMove={() => {
          pointerMovedRef.current = true;
        }}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        aria-label={`Emergency ID card preview. Showing ${side} side. Press Enter or click to flip.`}
        style={{
          rotateY: combinedRotateY,
          rotateX: tiltX,
        }}
        className="card-3d relative w-full aspect-[85.6/54] cursor-pointer rounded-[14px] outline-none focus-visible:ring-4 focus-visible:ring-[#c91520]/25"
      >
        {/* FRONT SIDE FACE WRAPPER (Clean 3D plane + midpoint visibility cutoff so front never mirrors on back) */}
        <motion.div
          aria-hidden={isBack}
          style={{ visibility: frontVisibility }}
          className={`card-face card-face-front ${isBack ? 'pointer-events-none' : 'pointer-events-auto'}`}
        >
          <article className="wallet-card-surface relative w-full h-full rounded-[14px] p-[5%] flex flex-col overflow-hidden border border-[#efb9bc] text-[#182331] shadow-[0_14px_32px_rgba(24,35,49,0.14)]">
            {/* Subtle interactive light sheen */}
            <div
              aria-hidden="true"
              className="no-print pointer-events-none absolute inset-0 z-20 transition-opacity duration-200"
              style={{
                opacity: tilt.active && !isBack ? 0.55 : 0,
                background: `radial-gradient(circle at ${tilt.glareX}% ${tilt.glareY}%, rgba(255,255,255,0.45), transparent 55%)`,
              }}
            />

            {/* Top Brand & Badges */}
            <div className="relative z-10 flex items-center justify-between">
              <div className="flex items-center gap-[1.4cqw] font-mono font-semibold text-[clamp(8.5px,1.85cqw,12px)] tracking-[0.06em]">
                <span
                  aria-hidden="true"
                  className="grid place-items-center w-[4.8cqw] h-[4.8cqw] min-w-[19px] min-h-[19px] bg-[#c91520] text-white rounded-[1.1cqw] font-display font-bold text-[clamp(15px,4cqw,24px)] leading-none"
                >
                  +
                </span>
                <span>
                  MEDICARD
                  <small className="block text-[clamp(6.5px,1.35cqw,9px)] text-[#6e7a8c] mt-0.5 tracking-[0.04em] font-medium">
                    PERSONAL HEALTH ID
                  </small>
                </span>
              </div>

              <div className="flex items-center gap-[1.1cqw]">
                <AnimatePresence>
                  {profile.organDonor && (
                    <motion.span
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.8, opacity: 0 }}
                      transition={{ duration: 0.18 }}
                      className="font-mono font-bold text-[clamp(6.8px,1.4cqw,9px)] tracking-[0.05em] text-white bg-[#2fa66c] px-[1.4cqw] py-[0.9cqw] rounded-[4px]"
                    >
                      ORGAN DONOR
                    </motion.span>
                  )}
                </AnimatePresence>
                <span className="font-mono font-semibold text-[clamp(7.5px,1.65cqw,10.5px)] tracking-[0.06em] text-[#c91520] bg-[#fff0f0] border border-[#f2c5c7] px-[1.5cqw] py-[0.9cqw] rounded-[4px]">
                  EMERGENCY
                </span>
              </div>
            </div>

            {/* Main Title & Avatar / Cross */}
            <div className="relative z-10 flex items-center justify-between gap-[2cqw] mt-[2%] mb-[1.2%]">
              <div>
                <span className="block font-mono text-[clamp(6.8px,1.45cqw,9.5px)] text-[#6e7a8c] tracking-[0.09em]">
                  MEDICAL IDENTIFICATION
                </span>
                <h3 className="font-display font-bold text-[clamp(15px,4.5cqw,26px)] leading-[1.02] tracking-[-0.02em] mt-[0.6cqw]">
                  IN CASE OF
                  <br />
                  EMERGENCY
                </h3>
              </div>

              {hasPhoto ? (
                <div className="w-[11.5cqw] h-[11.5cqw] rounded-[2.2cqw] overflow-hidden border-[1.5px] border-[#f2c5c7] bg-[#f7f8fa] shrink-0">
                  <img
                    src={profile.photo}
                    alt="Cardholder photo"
                    className="w-full h-full object-cover block"
                  />
                </div>
              ) : (
                <div
                  aria-hidden="true"
                  className="font-display font-bold text-[clamp(25px,8.8cqw,50px)] leading-none text-[#c91520] mr-[2%]"
                >
                  +
                </div>
              )}
            </div>

            {/* Person Name & Age */}
            <div className="relative z-10 flex items-end justify-between gap-[3cqw] border-b border-[#e8eaf0] pb-[2%]">
              <div className="min-w-0 flex-1">
                <span className="block font-mono text-[clamp(6.8px,1.45cqw,9.5px)] text-[#6e7a8c] tracking-[0.09em]">
                  CARD HOLDER
                </span>
                <strong className="block font-sans font-extrabold text-[clamp(12px,3.2cqw,19px)] tracking-[0.04em] mt-[0.4cqw] whitespace-nowrap overflow-hidden text-ellipsis">
                  {fullName}
                </strong>
              </div>

              <div className="shrink-0 text-right">
                <span className="block font-mono text-[clamp(6.8px,1.45cqw,9.5px)] text-[#6e7a8c] tracking-[0.09em]">
                  AGE
                </span>
                <strong className="block font-mono font-bold text-[clamp(12px,3.2cqw,19px)] tracking-[0.03em] mt-[0.4cqw] whitespace-nowrap">
                  {formattedAge || '--'}
                </strong>
              </div>
            </div>

            {/* Blood Group & Allergies / Medical Notes */}
            <div className="relative z-10 grid grid-cols-[22cqw_1fr] gap-[2cqw] items-stretch my-[1.8%] flex-1 min-h-0">
              <div className="bg-[#c91520] text-white rounded-[1.4cqw] px-[1.7cqw] py-[1.4cqw] flex flex-col justify-center min-w-0">
                <span className="font-mono text-[clamp(6.5px,1.4cqw,9.5px)] tracking-[0.05em]">
                  BLOOD GROUP
                </span>
                <strong
                  className={`font-display font-bold leading-[1.12] mt-[0.3cqw] ${
                    bloodGroup.length > 3
                      ? 'text-[clamp(10px,2.55cqw,15.5px)] tracking-[-0.02em]'
                      : 'text-[clamp(19px,5.1cqw,30px)]'
                  }`}
                >
                  {bloodGroup}
                </strong>
              </div>

              <div className="grid grid-rows-[minmax(0,0.85fr)_minmax(0,1.15fr)] gap-[0.9cqw] min-w-0 min-h-0">
                <div className="bg-[#f7f8fa] border border-[#edf0f3] rounded-[1cqw] px-[1.5cqw] py-[0.9cqw] min-w-0 min-h-0 flex flex-col justify-center overflow-hidden">
                  <span className="font-mono font-semibold text-[clamp(6.5px,1.35cqw,9px)] tracking-[0.06em] text-[#c91520] shrink-0">
                    ALLERGIES
                  </span>
                  <p
                    className={`font-medium mt-[0.3cqw] [overflow-wrap:anywhere] ${
                      allergies.length > 38
                        ? 'text-[clamp(7.2px,1.8cqw,10.5px)] leading-[1.15]'
                        : 'text-[clamp(8.5px,2.25cqw,13px)] leading-[1.22]'
                    }`}
                  >
                    {allergies}
                  </p>
                </div>

                <div className="bg-[#f7f8fa] border border-[#edf0f3] rounded-[1cqw] px-[1.5cqw] py-[0.9cqw] min-w-0 min-h-0 flex flex-col justify-center overflow-hidden">
                  <span className="font-mono font-semibold text-[clamp(6.5px,1.35cqw,9px)] tracking-[0.06em] text-[#c91520] shrink-0">
                    MEDICAL NOTES
                  </span>
                  <p
                    className={`font-medium mt-[0.3cqw] [overflow-wrap:anywhere] ${
                      notes.length > 78
                        ? 'text-[clamp(7.2px,1.8cqw,10.5px)] leading-[1.15]'
                        : 'text-[clamp(8.5px,2.25cqw,13px)] leading-[1.22]'
                    }`}
                  >
                    {notes}
                  </p>
                </div>
              </div>
            </div>

            {/* Bottom Footer */}
            <div className="relative z-10 flex justify-between items-center gap-[2cqw] border-t border-[#e8eaf0] pt-[1.6%] font-mono text-[clamp(6.5px,1.35cqw,9px)] tracking-[0.05em] text-[#6e7a8c]">
              <span className="whitespace-nowrap overflow-hidden text-ellipsis">
                {profile.organDonor
                  ? 'ORGAN DONOR • KEEP THIS CARD WITH YOU'
                  : 'KEEP THIS CARD WITH YOU'}
              </span>
              <span className="shrink-0">01 — 02</span>
            </div>
          </article>
        </motion.div>

        {/* BACK SIDE FACE WRAPPER (Clean 3D plane, rotated 180deg + midpoint visibility cutoff) */}
        <motion.div
          aria-hidden={!isBack}
          style={{ visibility: backVisibility }}
          className={`card-face card-face-back ${!isBack ? 'pointer-events-none' : 'pointer-events-auto'}`}
        >
          <article className="wallet-card-surface relative w-full h-full rounded-[14px] p-[5%] flex flex-col overflow-hidden border border-[#efb9bc] text-[#182331] shadow-[0_14px_32px_rgba(24,35,49,0.14)]">
            {/* Subtle interactive light sheen */}
            <div
              aria-hidden="true"
              className="no-print pointer-events-none absolute inset-0 z-20 transition-opacity duration-200"
              style={{
                opacity: tilt.active && isBack ? 0.55 : 0,
                background: `radial-gradient(circle at ${tilt.glareX}% ${tilt.glareY}%, rgba(255,255,255,0.45), transparent 55%)`,
              }}
            />

            {/* Top Brand & Contacts Chip */}
            <div className="relative z-10 flex items-center justify-between">
              <div className="flex items-center gap-[1.4cqw] font-mono font-semibold text-[clamp(8.5px,1.85cqw,12px)] tracking-[0.06em]">
                <span
                  aria-hidden="true"
                  className="grid place-items-center w-[4.8cqw] h-[4.8cqw] min-w-[19px] min-h-[19px] bg-[#c91520] text-white rounded-[1.1cqw] font-display font-bold text-[clamp(15px,4cqw,24px)] leading-none"
                >
                  +
                </span>
                <span>
                  MEDICARD
                  <small className="block text-[clamp(6.5px,1.35cqw,9px)] text-[#6e7a8c] mt-0.5 tracking-[0.04em] font-medium">
                    PERSONAL HEALTH ID
                  </small>
                </span>
              </div>

              <span className="font-mono font-semibold text-[clamp(7.5px,1.65cqw,10.5px)] tracking-[0.06em] text-[#c91520] bg-[#fff0f0] border border-[#f2c5c7] px-[1.5cqw] py-[0.9cqw] rounded-[4px]">
                CONTACTS
              </span>
            </div>

            {/* Heading */}
            <div className="relative z-10 mt-[1.8%] mb-[1.6%]">
              <span className="block font-mono text-[clamp(6.8px,1.45cqw,9.5px)] text-[#6e7a8c] tracking-[0.09em]">
                HELP IS ONE CALL AWAY
              </span>
              <h3 className="font-display font-bold text-[clamp(13px,3.8cqw,22px)] leading-[1.02] tracking-[-0.02em] mt-[0.6cqw]">
                EMERGENCY
                <br />
                <em className="not-italic text-[#c91520]">CONTACTS</em>
              </h3>
            </div>

            {/* Contact 01 */}
            <div className="relative z-10 flex items-center gap-[2.2cqw] px-[2.6%] py-[1.4%] bg-[#f7f8fa] border border-[#edf0f3] rounded-[1.4cqw] mb-[1.6%] min-h-0 flex-1 overflow-hidden">
              <span className="font-mono font-semibold text-[clamp(11px,2.5cqw,15px)] text-[#c91520] shrink-0">
                01
              </span>
              <div className="min-w-0 flex-1 flex flex-col justify-center gap-[0.65cqw]">
                <strong className="block font-sans font-extrabold text-[clamp(12px,3cqw,17px)] leading-[1.15] whitespace-nowrap overflow-hidden text-ellipsis">
                  {contact1Name}
                </strong>
                <small className="block font-semibold text-[#546174] text-[clamp(10px,2.2cqw,12.5px)] leading-[1.2] whitespace-nowrap overflow-hidden text-ellipsis">
                  {contact1Rel}
                </small>
                <a
                  href={contact1Href || undefined}
                  tabIndex={contact1Href ? undefined : -1}
                  className={`card-phone inline-block text-[#c91520] font-mono font-bold text-[clamp(11px,2.65cqw,15px)] leading-[1.2] no-underline whitespace-nowrap overflow-hidden text-ellipsis ${
                    contact1Phone ? 'hover:underline' : 'pointer-events-none'
                  }`}
                >
                  {contact1Phone || 'Phone number'}
                </a>
              </div>
            </div>

            {/* Contact 02 */}
            <div className="relative z-10 flex items-center gap-[2.2cqw] px-[2.6%] py-[1.4%] bg-[#f7f8fa] border border-[#edf0f3] rounded-[1.4cqw] mb-[1.6%] min-h-0 flex-1 overflow-hidden">
              <span className="font-mono font-semibold text-[clamp(11px,2.5cqw,15px)] text-[#c91520] shrink-0">
                02
              </span>
              <div className="min-w-0 flex-1 flex flex-col justify-center gap-[0.65cqw]">
                <strong className="block font-sans font-extrabold text-[clamp(12px,3cqw,17px)] leading-[1.15] whitespace-nowrap overflow-hidden text-ellipsis">
                  {contact2Name}
                </strong>
                <small className="block font-semibold text-[#546174] text-[clamp(10px,2.2cqw,12.5px)] leading-[1.2] whitespace-nowrap overflow-hidden text-ellipsis">
                  {contact2Rel}
                </small>
                <a
                  href={contact2Href || undefined}
                  tabIndex={contact2Href ? undefined : -1}
                  className={`card-phone inline-block text-[#c91520] font-mono font-bold text-[clamp(11px,2.65cqw,15px)] leading-[1.2] no-underline whitespace-nowrap overflow-hidden text-ellipsis ${
                    contact2Phone ? 'hover:underline' : 'pointer-events-none'
                  }`}
                >
                  {contact2Phone || 'Phone number'}
                </a>
              </div>
            </div>

            {/* Bottom Footer */}
            <div className="relative z-10 flex justify-between items-center gap-[2cqw] border-t border-[#e8eaf0] pt-[1.6%] font-mono text-[clamp(6.5px,1.35cqw,9px)] tracking-[0.05em] text-[#6e7a8c]">
              <span className="whitespace-nowrap overflow-hidden text-ellipsis">
                PLEASE CONTACT THE PEOPLE ABOVE
              </span>
              <span className="shrink-0">02 — 02</span>
            </div>
          </article>
        </motion.div>
      </motion.div>
    </div>
  );
}
