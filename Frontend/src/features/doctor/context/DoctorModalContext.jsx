import React, { createContext, useContext, useState, useCallback } from 'react';
import DoctorConfirmModal from '../component/DoctorConfirmModal';

const DoctorModalContext = createContext();

export function useDoctorModal() {
  const context = useContext(DoctorModalContext);
  if (!context) {
    throw new Error('useDoctorModal must be used within a DoctorModalProvider');
  }
  return context;
}

export const DoctorModalService = {
  confirmModal: null,
  showModal: null,
};

export function DoctorModalProvider({ children }) {
  const [modalState, setModalState] = useState({
    open: false,
    title: '',
    message: '',
    confirmText: 'Confirm',
    cancelText: 'Cancel',
    confirmColor: 'bg-[#061E8A] hover:bg-[#0A2BA8] focus:ring-blue-500/20',
    iconType: 'info',
      width: '400px',
    hideCancel: false,
    showReason: false,
    reasonPlaceholder: '-- Select Reason --',
    reasons: [],
    showInputTextarea: false,
    textareaPlaceholder: 'Enter observations and notes...',
    onConfirm: null,
    onCancel: null
  });

  const closeModal = useCallback(() => {
    setModalState(prev => ({ ...prev, open: false }));
  }, []);

  // Use for confirmation dialogs (returns a Promise)
  const confirmModal = useCallback((options) => {
    return new Promise((resolve) => {
      setModalState({
        open: true,
        title: options.title || 'Confirm',
        message: options.message || 'Are you sure?',
        confirmText: options.confirmText || 'Confirm',
        cancelText: options.cancelText || 'Cancel',
        confirmColor: options.confirmColor || 'bg-[#061E8A] hover:bg-[#0A2BA8]',
        iconType: options.iconType || 'info',
          width: options.width || '400px',
        hideCancel: false,
        showReason: options.showReason || false,
        reasonPlaceholder: options.reasonPlaceholder || '-- Select Reason --',
        reasons: options.reasons || [],
        showInputTextarea: options.showInputTextarea || false,
        textareaPlaceholder: options.textareaPlaceholder || 'Enter observations and notes...',
        onConfirm: (reason) => {
          closeModal();
          resolve({ isConfirmed: true, value: reason });
        },
        onCancel: () => {
          closeModal();
          resolve({ isConfirmed: false });
        }
      });
    });
  }, [closeModal]);

  // Use for simple alerts (returns a Promise resolved on OK)
  const showModal = useCallback((options) => {
    return new Promise((resolve) => {
      setModalState({
        open: true,
        title: options.title || 'Info',
        message: options.message || '',
        confirmText: options.confirmText || 'OK',
        cancelText: '',
        confirmColor: options.confirmColor || 'bg-[#061E8A] hover:bg-[#0A2BA8]',
        iconType: options.iconType || 'info',
          width: options.width || '400px',
        hideCancel: true,
        showReason: false,
        reasonPlaceholder: '',
        reasons: [],
        onConfirm: () => {
          closeModal();
          resolve({ isConfirmed: true });
        },
        onCancel: () => {
          closeModal();
          resolve({ isConfirmed: false });
        }
      });
    });
  }, [closeModal]);

  DoctorModalService.confirmModal = confirmModal;
  DoctorModalService.showModal = showModal;

  return (
    <DoctorModalContext.Provider value={{ confirmModal, showModal, closeModal }}>
      {children}
      <DoctorConfirmModal
        open={modalState.open}
        title={modalState.title}
        message={modalState.message}
        confirmText={modalState.confirmText}
        cancelText={modalState.cancelText}
        confirmColor={modalState.confirmColor}
        iconType={modalState.iconType}
        width={modalState.width}
        hideCancel={modalState.hideCancel}
        showReason={modalState.showReason}
        reasonPlaceholder={modalState.reasonPlaceholder}
        reasons={modalState.reasons}
        showInputTextarea={modalState.showInputTextarea}
        textareaPlaceholder={modalState.textareaPlaceholder}
        onConfirm={modalState.onConfirm}
        onCancel={modalState.onCancel}
      />
    </DoctorModalContext.Provider>
  );
}
