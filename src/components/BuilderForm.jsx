import { useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PenLine, ArrowLeftRight, User, Sparkles, RotateCcw, Upload, Trash2 } from 'lucide-react';
import { BLOOD_GROUPS, RELATION_SUGGESTIONS } from '../utils/medicard';

const TABS = [
  { id: 'all', label: 'All Sections' },
  { id: 'identity', label: 'Identity' },
  { id: 'medical', label: 'Medical' },
  { id: 'contacts', label: 'Contacts' },
];

const TAB_ORDER = ['identity', 'medical', 'contacts'];

const inputBaseClass =
  'block w-full min-w-0 box-border border border-[#e2e6ed] bg-[#fbfcfd] rounded-[9px] px-3.5 py-3 text-[14px] leading-5 text-[#182331] outline-none transition-all duration-200 focus:border-[#c91520] focus:ring-[3px] focus:ring-[#c91520]/10 focus:bg-white';

export default function BuilderForm({
  profile,
  activeTab,
  onSelectTab,
  onUpdateField,
  onDobChange,
  onToggleDonor,
  onSelectBloodGroup,
  onUploadPhoto,
  onRemovePhoto,
  onSwapContacts,
  onFocusSide,
  onFillSample,
  onResetCard,
  maxDob,
  ageError,
  phone1Error,
  phone2Error,
}) {
  const photoInputRef = useRef(null);

  const showSection = (sectionId) => activeTab === 'all' || activeTab === sectionId;
  const tabIndex = TAB_ORDER.indexOf(activeTab);

  const allergiesLen = (profile.allergies || '').length;
  const notesLen = (profile.notes || '').length;

  const getCounterTone = (len, max) => {
    if (len >= max) return 'text-[#c91520]';
    if (len >= Math.floor(max * 0.85)) return 'text-[#c26d18]';
    return 'text-[#9ba3af]';
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
      className="no-print bg-white border border-[#e6e9f0] rounded-[19px] p-4 sm:p-6 shadow-[0_8px_28px_rgba(24,35,49,0.03)]"
      aria-labelledby="detailsHeading"
    >
      {/* Heading */}
      <div className="flex items-center justify-between gap-3 mb-4">
        <div>
          <span className="font-mono text-[9px] tracking-[0.14em] text-[#c91520]">
            CARD BUILDER
          </span>
          <h2
            id="detailsHeading"
            className="font-display text-[20px] font-bold tracking-[-0.02em] mt-0.5 text-[#182331]"
          >
            Customize your details
          </h2>
          <p className="text-[11px] text-[#6e7a8c] mt-1">
            Pick your blood type or type directly to update the card.
          </p>
        </div>

        <span
          aria-hidden="true"
          className="w-10 h-10 rounded-[11px] grid place-items-center bg-[#fff0f0] border border-[#f3d1d2] text-[#c91520] shrink-0"
        >
          <PenLine className="w-4 h-4" />
        </span>
      </div>

      {/* Step Tabs */}
      <div
        className="flex flex-wrap gap-1.5 bg-[#f3f5f8] p-1 rounded-[11px] mb-4"
        role="tablist"
        aria-label="Card sections"
      >
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelectTab(tab.id)}
              className={`relative flex-1 min-w-[90px] border-0 text-[11px] font-bold py-[9px] px-2.5 rounded-[8px] transition-colors ${
                active ? 'text-[#c91520]' : 'text-[#6e7a8c] hover:text-[#182331]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="activeTabPill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 bg-white rounded-[8px] shadow-[0_2px_7px_rgba(24,35,49,0.07)]"
                />
              )}
              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
      </div>

      <form onSubmit={(e) => e.preventDefault()} autoComplete="off" noValidate>
        {/* PERSONAL IDENTITY */}
        <AnimatePresence initial={false}>
          {showSection('identity') && (
            <motion.section
              key="identity"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
              className="border-t border-[#e6e9f0] py-5"
            >
              <div className="mb-4">
                <h3 className="font-display text-[14px] font-bold text-[#182331]">
                  Personal identity
                </h3>
                <p className="text-[10.5px] text-[#6e7a8c] mt-0.5">
                  Name, age, photo, and donor status
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.35fr)_minmax(100px,0.65fr)_minmax(0,1fr)] gap-3 items-start">
                <div className="sm:col-span-2 md:col-span-1 min-w-0">
                  <label
                    htmlFor="fullName"
                    className="block font-mono text-[9px] tracking-[0.08em] text-[#6d788b] mb-1.5"
                  >
                    FULL NAME
                  </label>
                  <input
                    id="fullName"
                    type="text"
                    maxLength={45}
                    value={profile.fullName}
                    onFocus={() => onFocusSide('front')}
                    onChange={(e) => onUpdateField('fullName', e.target.value)}
                    placeholder="Enter your full name"
                    className={`${inputBaseClass} h-[46px]`}
                  />
                </div>

                <div className="min-w-0">
                  <label
                    htmlFor="age"
                    className="block font-mono text-[9px] tracking-[0.08em] text-[#6d788b] mb-1.5"
                  >
                    AGE (YEARS)
                  </label>
                  <input
                    id="age"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={130}
                    step={1}
                    value={profile.age}
                    onFocus={() => onFocusSide('front')}
                    onChange={(e) => onUpdateField('age', e.target.value)}
                    placeholder="e.g. 28"
                    className={`${inputBaseClass} h-[46px] ${
                      ageError ? '!border-[#c91520] !bg-[#fff8f8]' : ''
                    }`}
                  />
                  <small
                    id="ageError"
                    aria-live="polite"
                    className="block min-h-[14px] mt-1 text-[10px] text-[#c91520]"
                  >
                    {ageError}
                  </small>
                </div>

                <div className="min-w-0">
                  <label
                    htmlFor="dob"
                    className="block font-mono text-[9px] tracking-[0.08em] text-[#6d788b] mb-1.5"
                  >
                    DATE OF BIRTH
                  </label>
                  <input
                    id="dob"
                    type="date"
                    max={maxDob}
                    value={profile.dob}
                    onFocus={() => onFocusSide('front')}
                    onChange={(e) => onDobChange(e.target.value)}
                    title="Select date of birth to auto-calculate age"
                    className={`${inputBaseClass} h-[46px]`}
                  />
                </div>
              </div>

              {/* Photo & Organ Donor */}
              <div className="grid grid-cols-1 md:grid-cols-[1.2fr_0.8fr] gap-3 mt-3.5">
                <div className="flex items-center gap-3 p-3 rounded-[11px] border border-[#eaedf3] bg-[#fafbfc]">
                  <div className="w-11 h-11 rounded-[10px] bg-[#eef1f6] grid place-items-center overflow-hidden shrink-0 text-[#6e7a8c]">
                    {profile.photo && profile.photo.startsWith('data:image/') ? (
                      <img
                        src={profile.photo}
                        alt="Uploaded cardholder photo"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User className="w-5 h-5" aria-hidden="true" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <strong className="block text-[11px] font-bold text-[#182331]">
                      Cardholder photo (optional)
                    </strong>
                    <small className="block text-[9.5px] text-[#6e7a8c] mt-0.5">
                      Shown on front of card for visual ID
                    </small>
                    <div className="flex gap-1.5 mt-2">
                      <button
                        type="button"
                        onClick={() => photoInputRef.current?.click()}
                        className="inline-flex items-center gap-1 border border-[#e4c6c8] bg-white hover:bg-[#fff0f0] text-[#c91520] text-[10px] font-bold px-2.5 py-1 rounded-[7px] transition-colors"
                      >
                        <Upload className="w-2.5 h-2.5" aria-hidden="true" />
                        Upload photo
                      </button>
                      {profile.photo && (
                        <button
                          type="button"
                          onClick={onRemovePhoto}
                          className="inline-flex items-center gap-1 border border-[#e6e9f0] bg-white hover:bg-[#f5f7fa] text-[#6e7a8c] text-[10px] font-bold px-2.5 py-1 rounded-[7px] transition-colors"
                        >
                          <Trash2 className="w-2.5 h-2.5" aria-hidden="true" />
                          Remove
                        </button>
                      )}
                      <input
                        ref={photoInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          if (e.target.files?.[0]) {
                            onUploadPhoto(e.target.files[0]);
                            e.target.value = '';
                          }
                        }}
                      />
                    </div>
                  </div>
                </div>

                <label
                  htmlFor="organDonor"
                  className="relative flex items-center gap-3 p-3 rounded-[11px] border border-[#eaedf3] bg-[#fafbfc] cursor-pointer hover:border-[#d8dee8] transition-colors"
                >
                  <input
                    type="checkbox"
                    id="organDonor"
                    checked={Boolean(profile.organDonor)}
                    onChange={(e) => onToggleDonor(e.target.checked)}
                    className="sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className={`w-[38px] h-[22px] rounded-full p-[3px] flex items-center shrink-0 transition-colors duration-200 ${
                      profile.organDonor ? 'bg-[#2fa66c] justify-end' : 'bg-[#d6dce6] justify-start'
                    }`}
                  >
                    <motion.span
                      layout
                      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                      className="w-4 h-4 rounded-full bg-white shadow-[0_1px_4px_rgba(0,0,0,0.18)]"
                    />
                  </span>
                  <span>
                    <strong className="block text-[11px] font-bold text-[#182331]">
                      Organ Donor
                    </strong>
                    <small className="block text-[9.5px] text-[#6e7a8c] mt-0.5">
                      Adds badge on front
                    </small>
                  </span>
                </label>
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        {/* MEDICAL INFORMATION */}
        <AnimatePresence initial={false}>
          {showSection('medical') && (
            <motion.section
              key="medical"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
              className="border-t border-[#e6e9f0] py-5"
            >
              <div className="mb-4">
                <h3 className="font-display text-[14px] font-bold text-[#182331]">
                  Medical information
                </h3>
                <p className="text-[10.5px] text-[#6e7a8c] mt-0.5">
                  Blood group, allergies, and medical notes
                </p>
              </div>

              {/* Blood Group Matrix */}
              <div>
                <label
                  id="bloodGroupLabel"
                  className="block font-mono text-[9px] tracking-[0.08em] text-[#6d788b] mb-1.5"
                >
                  BLOOD GROUP
                </label>
                <div
                  className="flex flex-wrap gap-1.5"
                  role="group"
                  aria-labelledby="bloodGroupLabel"
                >
                  {BLOOD_GROUPS.map((group) => {
                    const selected = profile.bloodGroup === group;
                    return (
                      <motion.button
                        key={group}
                        type="button"
                        whileTap={{ scale: 0.94 }}
                        aria-pressed={selected}
                        onClick={() => onSelectBloodGroup(selected ? '' : group)}
                        className={`font-mono font-bold text-[11px] leading-none px-3 py-2.5 rounded-[8px] border transition-all duration-150 ${
                          selected
                            ? 'bg-[#c91520] border-[#c91520] text-white shadow-[0_4px_10px_rgba(201,21,32,0.16)]'
                            : 'bg-[#fbfcfd] border-[#e2e6ed] text-[#182331] hover:border-[#e6aeb2] hover:text-[#c91520]'
                        }`}
                      >
                        {group}
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              {/* Allergies */}
              <div className="mt-3.5">
                <label
                  htmlFor="allergies"
                  className="block font-mono text-[9px] tracking-[0.08em] text-[#6d788b] mb-1.5"
                >
                  ALLERGIES
                </label>
                <input
                  id="allergies"
                  type="text"
                  maxLength={70}
                  value={profile.allergies}
                  onFocus={() => onFocusSide('front')}
                  onChange={(e) => onUpdateField('allergies', e.target.value)}
                  placeholder="e.g. Penicillin, Peanuts, Latex"
                  className={`${inputBaseClass} h-[42px]`}
                />
                <div
                  className={`flex justify-between mt-1.5 font-mono text-[8.5px] transition-colors ${getCounterTone(
                    allergiesLen,
                    70
                  )}`}
                >
                  <span>UP TO 70 CHARACTERS</span>
                  <span>{allergiesLen} / 70</span>
                </div>
              </div>

              {/* Medical Notes */}
              <div className="mt-3.5">
                <label
                  htmlFor="notes"
                  className="block font-mono text-[9px] tracking-[0.08em] text-[#6d788b] mb-1.5"
                >
                  MEDICAL NOTES &amp; MEDICATIONS
                </label>
                <textarea
                  id="notes"
                  maxLength={150}
                  rows={3}
                  value={profile.notes}
                  onFocus={() => onFocusSide('front')}
                  onChange={(e) => onUpdateField('notes', e.target.value)}
                  placeholder="Add medications, implants, or responder instructions..."
                  className={`${inputBaseClass} resize-y min-h-[104px] leading-[1.5]`}
                />
                <div
                  className={`flex justify-between mt-1.5 font-mono text-[8.5px] transition-colors ${getCounterTone(
                    notesLen,
                    150
                  )}`}
                >
                  <span>UP TO 150 CHARACTERS</span>
                  <span>{notesLen} / 150</span>
                </div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        {/* EMERGENCY CONTACTS */}
        <AnimatePresence initial={false}>
          {showSection('contacts') && (
            <motion.section
              key="contacts"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
              className="border-t border-[#e6e9f0] py-5"
            >
              <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
                <div>
                  <h3 className="font-display text-[14px] font-bold text-[#182331]">
                    Emergency contacts
                  </h3>
                  <p className="text-[10.5px] text-[#6e7a8c] mt-0.5">
                    People responders should call first
                  </p>
                </div>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={onSwapContacts}
                  title="Swap primary and secondary contacts"
                  className="inline-flex items-center gap-1.5 border border-[#e4c6c8] bg-white hover:bg-[#fff0f0] text-[#c91520] text-[10px] font-bold px-2.5 py-1.5 rounded-[7px] transition-colors"
                >
                  <ArrowLeftRight className="w-3 h-3" aria-hidden="true" />
                  Swap 01 ↔ 02
                </motion.button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {/* Primary Contact */}
                <div className="p-4 border border-[#eceef2] rounded-[12px] bg-[#fafbfc] min-w-0">
                  <div className="flex items-center gap-2.5 mb-3">
                    <span className="grid place-items-center w-6 h-6 rounded-[7px] bg-[#c91520] text-white font-mono text-[10px] font-semibold shrink-0">
                      01
                    </span>
                    <div>
                      <strong className="block text-[11px] font-bold text-[#182331]">
                        Primary contact
                      </strong>
                      <small className="block text-[9px] text-[#6e7a8c] mt-0.5">
                        First person to contact
                      </small>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5">
                    <div>
                      <label
                        htmlFor="contact1"
                        className="block font-mono text-[9px] tracking-[0.08em] text-[#6d788b] mb-1.5"
                      >
                        NAME
                      </label>
                      <input
                        id="contact1"
                        type="text"
                        maxLength={35}
                        value={profile.contact1}
                        onFocus={() => onFocusSide('back')}
                        onChange={(e) => onUpdateField('contact1', e.target.value)}
                        placeholder="Contact name"
                        className={`${inputBaseClass} h-[42px]`}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="relation1"
                        className="block font-mono text-[9px] tracking-[0.08em] text-[#6d788b] mb-1.5"
                      >
                        RELATIONSHIP
                      </label>
                      <input
                        id="relation1"
                        type="text"
                        maxLength={25}
                        list="relationSuggestions"
                        value={profile.relation1}
                        onFocus={() => onFocusSide('back')}
                        onChange={(e) => onUpdateField('relation1', e.target.value)}
                        placeholder="e.g. Spouse, Parent"
                        className={`${inputBaseClass} h-[42px]`}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="phone1"
                        className="block font-mono text-[9px] tracking-[0.08em] text-[#6d788b] mb-1.5"
                      >
                        PHONE NUMBER
                      </label>
                      <input
                        id="phone1"
                        type="tel"
                        inputMode="tel"
                        maxLength={20}
                        value={profile.phone1}
                        onFocus={() => onFocusSide('back')}
                        onChange={(e) => onUpdateField('phone1', e.target.value)}
                        placeholder="e.g. +1 555 014 2890"
                        className={`${inputBaseClass} h-[42px] ${
                          phone1Error ? '!border-[#c91520] !bg-[#fff8f8]' : ''
                        }`}
                      />
                      <small
                        id="phone1Error"
                        aria-live="polite"
                        className="block min-h-[14px] mt-1 text-[10px] text-[#c91520]"
                      >
                        {phone1Error}
                      </small>
                    </div>
                  </div>
                </div>

                {/* Secondary Contact */}
                <div className="p-4 border border-[#eceef2] rounded-[12px] bg-[#fafbfc] min-w-0">
                  <div className="flex items-center gap-2.5 mb-3">
                    <span className="grid place-items-center w-6 h-6 rounded-[7px] bg-[#c91520] text-white font-mono text-[10px] font-semibold shrink-0">
                      02
                    </span>
                    <div>
                      <strong className="block text-[11px] font-bold text-[#182331]">
                        Secondary contact
                      </strong>
                      <small className="block text-[9px] text-[#6e7a8c] mt-0.5">
                        Backup person or doctor
                      </small>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5">
                    <div>
                      <label
                        htmlFor="contact2"
                        className="block font-mono text-[9px] tracking-[0.08em] text-[#6d788b] mb-1.5"
                      >
                        NAME
                      </label>
                      <input
                        id="contact2"
                        type="text"
                        maxLength={35}
                        value={profile.contact2}
                        onFocus={() => onFocusSide('back')}
                        onChange={(e) => onUpdateField('contact2', e.target.value)}
                        placeholder="Contact name"
                        className={`${inputBaseClass} h-[42px]`}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="relation2"
                        className="block font-mono text-[9px] tracking-[0.08em] text-[#6d788b] mb-1.5"
                      >
                        RELATIONSHIP
                      </label>
                      <input
                        id="relation2"
                        type="text"
                        maxLength={25}
                        list="relationSuggestions"
                        value={profile.relation2}
                        onFocus={() => onFocusSide('back')}
                        onChange={(e) => onUpdateField('relation2', e.target.value)}
                        placeholder="e.g. Primary Doctor"
                        className={`${inputBaseClass} h-[42px]`}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="phone2"
                        className="block font-mono text-[9px] tracking-[0.08em] text-[#6d788b] mb-1.5"
                      >
                        PHONE NUMBER
                      </label>
                      <input
                        id="phone2"
                        type="tel"
                        inputMode="tel"
                        maxLength={20}
                        value={profile.phone2}
                        onFocus={() => onFocusSide('back')}
                        onChange={(e) => onUpdateField('phone2', e.target.value)}
                        placeholder="e.g. +1 555 019 4412"
                        className={`${inputBaseClass} h-[42px] ${
                          phone2Error ? '!border-[#c91520] !bg-[#fff8f8]' : ''
                        }`}
                      />
                      <small
                        id="phone2Error"
                        aria-live="polite"
                        className="block min-h-[14px] mt-1 text-[10px] text-[#c91520]"
                      >
                        {phone2Error}
                      </small>
                    </div>
                  </div>
                </div>
              </div>

              <datalist id="relationSuggestions">
                {RELATION_SUGGESTIONS.map((item) => (
                  <option key={item} value={item} />
                ))}
              </datalist>
            </motion.section>
          )}
        </AnimatePresence>
      </form>

      {/* Step Footer Navigation */}
      {activeTab !== 'all' && (
        <div className="flex gap-2.5 mt-3 pt-3.5 border-t border-[#e6e9f0]">
          <button
            type="button"
            disabled={tabIndex <= 0}
            onClick={() => tabIndex > 0 && onSelectTab(TAB_ORDER[tabIndex - 1])}
            className="flex-1 border border-[#e6e9f0] rounded-[8px] bg-white hover:border-[#e9b7ba] hover:text-[#c91520] text-[#546174] py-2.5 px-3 text-[11px] font-bold transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            ← Previous Step
          </button>
          <button
            type="button"
            onClick={() =>
              tabIndex >= 0 && tabIndex < TAB_ORDER.length - 1
                ? onSelectTab(TAB_ORDER[tabIndex + 1])
                : onSelectTab('all')
            }
            className="flex-1 border border-[#ebc2c4] rounded-[8px] bg-[#fff9f9] hover:bg-[#fff0f0] text-[#c91520] py-2.5 px-3 text-[11px] font-bold transition-colors"
          >
            {tabIndex >= TAB_ORDER.length - 1 ? 'View All Sections ✓' : 'Next Step →'}
          </button>
        </div>
      )}

      {/* Builder Bottom Actions */}
      <div className="flex flex-col sm:flex-row gap-2.5 mt-4 pt-4 border-t border-[#e6e9f0]">
        <motion.button
          type="button"
          whileTap={{ scale: 0.98 }}
          onClick={onFillSample}
          className="flex-1 inline-flex items-center justify-center gap-1.5 border border-[#e6e9f0] rounded-[8px] bg-white hover:border-[#e9b7ba] hover:text-[#c91520] text-[#546174] py-2.5 px-3 text-[11px] font-bold transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          Fill Sample
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.98 }}
          onClick={onResetCard}
          className="flex-1 inline-flex items-center justify-center gap-1.5 border border-[#e6e9f0] rounded-[8px] bg-white hover:bg-[#fff0f0] hover:border-[#c91520] hover:text-[#c91520] text-[#546174] py-2.5 px-3 text-[11px] font-bold transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          Reset Card
        </motion.button>
      </div>
    </motion.section>
  );
}
