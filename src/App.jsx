import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import Topbar from './components/Topbar';
import HeroBanner from './components/HeroBanner';
import PreviewDock from './components/PreviewDock';
import BuilderForm from './components/BuilderForm';
import ConfirmModal from './components/ConfirmModal';
import {
  PROFILE_FIELDS,
  SAMPLE_PROFILE,
  STORAGE_KEY,
  calculateAgeFromDob,
  computeReadiness,
  createEmptyProfile,
  downloadCardPdf,
  getTodayDateString,
  hasAnyProfileData,
  loadStoredData,
  resizePhotoFile,
  validateAge,
  validatePhone,
} from './utils/medicard';

export default function App() {
  const initial = useMemo(() => loadStoredData(), []);
  const [store, setStore] = useState(initial.store);
  const [activeTab, setActiveTab] = useState('all');
  const [saveStatus, setSaveStatus] = useState(
    initial.error
      ? { state: 'warning', text: 'UNABLE TO READ SAVED DATA' }
      : { state: 'saved', text: 'SAVED ON THIS DEVICE' }
  );
  const [toastMessage, setToastMessage] = useState('');
  const [promptState, setPromptState] = useState({
    open: false,
    title: '',
    initialValue: '',
    onSubmit: null,
  });
  const [confirmState, setConfirmState] = useState({
    open: false,
    title: '',
    message: '',
    confirmLabel: 'Confirm',
    onConfirm: null,
  });

  const saveTimerRef = useRef(null);
  const toastTimerRef = useRef(null);
  const isFirstRenderRef = useRef(true);

  const activeProfile = useMemo(() => {
    return (
      store.profiles.find((p) => p.id === store.activeProfileId) ||
      store.profiles[0] ||
      createEmptyProfile('default', 'My Card')
    );
  }, [store.profiles, store.activeProfileId]);

  const maxDob = useMemo(() => getTodayDateString(), []);
  const ageValidation = useMemo(() => validateAge(activeProfile.age), [activeProfile.age]);
  const phone1Validation = useMemo(() => validatePhone(activeProfile.phone1), [activeProfile.phone1]);
  const phone2Validation = useMemo(() => validatePhone(activeProfile.phone2), [activeProfile.phone2]);

  const readiness = useMemo(
    () => computeReadiness(activeProfile, ageValidation.formatted, phone1Validation.valid),
    [activeProfile, ageValidation.formatted, phone1Validation.valid]
  );

  // Sync print mode to body and @page style tag
  useEffect(() => {
    const mode = store.settings.printMode === 'card' ? 'card' : 'sheet';
    document.body.dataset.printMode = mode;
    const styleEl = document.getElementById('printPageStyle');
    if (styleEl) {
      styleEl.textContent =
        mode === 'card'
          ? '@page { size: 85.6mm 54mm; margin: 0; }'
          : '@page { size: auto; margin: 12mm; }';
    }
  }, [store.settings.printMode]);

  // Persist store to localStorage
  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      return;
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
      setSaveStatus({ state: 'saving', text: 'SAVING...' });
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        setSaveStatus({ state: 'saved', text: 'SAVED ON THIS DEVICE' });
      }, 320);
    } catch (error) {
      setSaveStatus({ state: 'warning', text: 'STORAGE FULL / BLOCKED' });
      console.warn('Unable to save Medicard data.', error);
    }
  }, [store]);

  useEffect(() => {
    return () => {
      clearTimeout(saveTimerRef.current);
      clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((message) => {
    setToastMessage(message);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage('');
    }, 3500);
  }, []);

  const updateActiveProfile = useCallback((updater) => {
    setStore((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) => {
        if (p.id !== prev.activeProfileId) return p;
        return typeof updater === 'function' ? updater(p) : { ...p, ...updater };
      }),
    }));
  }, []);

  const setSide = useCallback((nextSide) => {
    const valid = nextSide === 'back' ? 'back' : 'front';
    setStore((prev) => {
      if (prev.settings.side === valid) return prev;
      return { ...prev, settings: { ...prev.settings, side: valid } };
    });
  }, []);

  const flipSide = useCallback(() => {
    setStore((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        side: prev.settings.side === 'back' ? 'front' : 'back',
      },
    }));
  }, []);

  const handleSelectTab = useCallback(
    (tab) => {
      setActiveTab(tab);
      if (tab === 'contacts') {
        setSide('back');
      } else if (tab === 'identity' || tab === 'medical') {
        setSide('front');
      }
    },
    [setSide]
  );

  const openConfirm = useCallback((title, message, confirmLabel, onConfirm) => {
    setPromptState((prev) => ({ ...prev, open: false }));
    setConfirmState({ open: true, title, message, confirmLabel, onConfirm });
  }, []);

  const closeConfirm = useCallback(() => {
    setConfirmState((prev) => ({ ...prev, open: false, onConfirm: null }));
  }, []);

  const openPrompt = useCallback((title, initialValue, onSubmit) => {
    setConfirmState((prev) => ({ ...prev, open: false }));
    setPromptState({ open: true, title, initialValue, onSubmit });
  }, []);

  const closePrompt = useCallback(() => {
    setPromptState((prev) => ({ ...prev, open: false, onSubmit: null }));
  }, []);

  // Profile actions
  const handleSelectProfile = (id) => {
    setStore((prev) => ({ ...prev, activeProfileId: id }));
  };

  const handleNewProfile = () => {
    openPrompt('New card profile name', `Family Member ${store.profiles.length + 1}`, (name) => {
      const id = `p_${Date.now()}`;
      const created = createEmptyProfile(id, name);
      setStore((prev) => ({
        ...prev,
        activeProfileId: id,
        profiles: [...prev.profiles, created],
      }));
      closePrompt();
      showToast(`Created profile "${name}".`);
    });
  };

  const handleRenameProfile = () => {
    openPrompt('Rename current profile', activeProfile.label, (name) => {
      updateActiveProfile({ label: name });
      closePrompt();
      showToast(`Renamed profile to "${name}".`);
    });
  };

  const handleDeleteProfile = () => {
    if (store.profiles.length <= 1) return;
    const target = activeProfile;
    openConfirm(
      'Delete card profile?',
      `Are you sure you want to permanently delete "${target.label}"?`,
      'Delete profile',
      () => {
        closeConfirm();
        setStore((prev) => {
          const remaining = prev.profiles.filter((p) => p.id !== target.id);
          return {
            ...prev,
            profiles: remaining,
            activeProfileId: remaining[0].id,
          };
        });
        showToast(`Deleted "${target.label}".`);
      }
    );
  };

  // Field updates
  const handleUpdateField = (field, value) => {
    updateActiveProfile({ [field]: value });
  };

  const handleDobChange = (dobValue) => {
    const computedAge = dobValue ? calculateAgeFromDob(dobValue) : '';
    updateActiveProfile((prev) => ({
      ...prev,
      dob: dobValue,
      age: computedAge !== '' ? computedAge : prev.age,
    }));
  };

  const handleToggleDonor = (checked) => {
    setSide('front');
    updateActiveProfile({ organDonor: checked });
  };

  const handleSelectBloodGroup = (group) => {
    setSide('front');
    updateActiveProfile({ bloodGroup: group });
  };

  const handleUploadPhoto = async (file) => {
    try {
      const compressed = await resizePhotoFile(file);
      setSide('front');
      updateActiveProfile({ photo: compressed });
      showToast('Photo added to your card.');
    } catch (err) {
      showToast(err.message || 'Please select a valid image file.');
    }
  };

  const handleRemovePhoto = () => {
    updateActiveProfile({ photo: '' });
    showToast('Cardholder photo removed.');
  };

  const handleSwapContacts = () => {
    updateActiveProfile((prev) => ({
      ...prev,
      contact1: prev.contact2,
      relation1: prev.relation2,
      phone1: prev.phone2,
      contact2: prev.contact1,
      relation2: prev.relation1,
      phone2: prev.phone1,
    }));
    setSide('back');
    showToast('Primary and secondary contacts swapped.');
  };

  const handleFillSample = () => {
    const applySample = () => {
      updateActiveProfile((prev) => {
        const next = { ...prev, organDonor: SAMPLE_PROFILE.organDonor };
        PROFILE_FIELDS.forEach((f) => {
          next[f] = SAMPLE_PROFILE[f] || '';
        });
        return next;
      });
      showToast('Sample emergency card loaded.');
    };

    if (hasAnyProfileData(activeProfile)) {
      openConfirm(
        'Replace current details?',
        `Fill "${activeProfile.label}" with sample emergency card information?`,
        'Fill sample',
        () => {
          closeConfirm();
          applySample();
        }
      );
      return;
    }
    applySample();
  };

  const handleResetCard = () => {
    openConfirm(
      'Reset emergency card?',
      `Are you sure you want to clear all saved details and contacts on "${activeProfile.label}"?`,
      'Yes, Reset',
      () => {
        closeConfirm();
        const label = activeProfile.label;
        updateActiveProfile((prev) => createEmptyProfile(prev.id, prev.label));
        setSide('front');
        showToast(`All details on "${label}" have been reset.`);
      }
    );
  };

  const handleDownloadPdf = () => {
    const runExport = async () => {
      await downloadCardPdf(activeProfile, store.settings.printMode);
      showToast('Emergency card PDF downloaded.');
    };

    if (!hasAnyProfileData(activeProfile)) {
      openConfirm(
        'Download blank PDF?',
        'Your emergency card is currently empty. Do you want to download a blank PDF anyway?',
        'Download PDF',
        () => {
          closeConfirm();
          runExport();
        }
      );
      return;
    }
    runExport();
  };

  const handlePrint = () => {
    if (!hasAnyProfileData(activeProfile)) {
      openConfirm(
        'Print blank card?',
        'Your emergency card is currently empty. Print a blank card anyway?',
        'Print blank',
        () => {
          closeConfirm();
          setTimeout(() => window.print(), 60);
        }
      );
      return;
    }
    window.print();
  };

  return (
    <MotionConfig reducedMotion="user">
      <Topbar
        profiles={store.profiles}
        activeProfileId={activeProfile.id}
        onSelectProfile={handleSelectProfile}
        onNewProfile={handleNewProfile}
        onRenameProfile={handleRenameProfile}
        onDeleteProfile={handleDeleteProfile}
        saveStatus={saveStatus}
      />

      <main className="print-shell max-w-[1440px] w-[96%] sm:w-[94%] mx-auto">
        <HeroBanner readiness={readiness} />

        <div className="print-grid grid grid-cols-1 lg:grid-cols-[minmax(420px,0.95fr)_minmax(0,1.25fr)] gap-6 xl:gap-8 items-start">
          <PreviewDock
            profile={activeProfile}
            formattedAge={ageValidation.formatted}
            side={store.settings.side}
            onSelectSide={setSide}
            onFlipSide={flipSide}
            printMode={store.settings.printMode}
            onChangePrintMode={(mode) =>
              setStore((prev) => ({
                ...prev,
                settings: { ...prev.settings, printMode: mode === 'card' ? 'card' : 'sheet' },
              }))
            }
            onDownloadPdf={handleDownloadPdf}
            onPrint={handlePrint}
            promptState={promptState}
            onSubmitPrompt={(val) => promptState.onSubmit?.(val)}
            onCancelPrompt={closePrompt}
            toastMessage={toastMessage}
          />

          <BuilderForm
            profile={activeProfile}
            activeTab={activeTab}
            onSelectTab={handleSelectTab}
            onUpdateField={handleUpdateField}
            onDobChange={handleDobChange}
            onToggleDonor={handleToggleDonor}
            onSelectBloodGroup={handleSelectBloodGroup}
            onUploadPhoto={handleUploadPhoto}
            onRemovePhoto={handleRemovePhoto}
            onSwapContacts={handleSwapContacts}
            onFocusSide={setSide}
            onFillSample={handleFillSample}
            onResetCard={handleResetCard}
            maxDob={maxDob}
            ageError={ageValidation.error}
            phone1Error={phone1Validation.error}
            phone2Error={phone2Validation.error}
          />
        </div>

        <footer className="no-print flex flex-wrap justify-between gap-4 border-t border-[#e3e6ec] mt-7 mb-6 pt-4 text-[#98a0ad] font-mono text-[8.5px] tracking-[0.08em]">
          <span>
            <b className="text-[#c91520]">MEDICARD</b> / INTERACTIVE EMERGENCY ID STUDIO
          </span>
          <span>
            DESIGNED FOR EVERYDAY SAFETY <i className="not-italic text-[#c91520]">✚</i>
          </span>
        </footer>
      </main>

      <ConfirmModal
        modalState={confirmState}
        onCancel={closeConfirm}
        onConfirm={() => confirmState.onConfirm?.()}
      />
    </MotionConfig>
  );
}
