import { DoctorModalService } from '../context/DoctorModalContext';

// Internal state for tracking active modal
let _activeTimerHandle = null;

const DoctorSwal = {
  fire: (arg1, arg2, arg3) => {
    let options = {};
    
    // Handle Swal.fire({ title: '...', text: '...' })
    if (typeof arg1 === 'object') {
      options = { ...arg1 };
      options.iconType = options.icon || 'info';
      options.message = options.text || options.html || '';
      if (options.confirmButtonText) {
        options.confirmText = options.confirmButtonText;
      }
      if (options.cancelButtonText) {
        options.cancelText = options.cancelButtonText;
      }
    } 
    // Handle Swal.fire('Title', 'Message', 'info')
    else {
      options = {
        title: arg1,
        message: arg2 || '',
        iconType: arg3 || 'info'
      };
    }
    
    // Fallback if context is not initialized (e.g. outside provider)
    if (!DoctorModalService.confirmModal) {
      console.warn("DoctorModalService not initialized yet — using console fallback.");
      console.info(`[DoctorSwal Fallback] ${options.title} - ${options.message}`);
      return Promise.resolve({ isConfirmed: false });
    }

    // Handle input dialogs (e.g. Swal.fire({ input: 'text', inputValidator: ... }))
    if (options.input) {
      const inputValue = prompt(options.inputLabel || options.title || 'Input required:');
      if (inputValue === null) {
        return Promise.resolve({ isConfirmed: false, isDismissed: true });
      }
      if (options.inputValidator) {
        const validationMsg = options.inputValidator(inputValue);
        if (validationMsg) {
          return DoctorModalService.showModal({
            title: 'Validation Error',
            message: validationMsg,
            iconType: 'warning'
          }).then(() => DoctorSwal.fire(arg1, arg2, arg3));
        }
      }
      return Promise.resolve({ isConfirmed: true, value: inputValue });
    }

    // Handle timer-based auto-close modals
    if (options.timer && !options.showCancelButton) {
      // Call didOpen callback if provided
      if (typeof options.didOpen === 'function') {
        setTimeout(() => {
          try { options.didOpen(); } catch (_) { /* ignore */ }
        }, 0);
      }

      return new Promise((resolve) => {
        // Show the modal
        const modalPromise = DoctorModalService.showModal(options);

        // Auto-close after timer
        _activeTimerHandle = setTimeout(() => {
          _activeTimerHandle = null;
          DoctorSwal.close();
          resolve({ isConfirmed: false, isDismissed: true, dismiss: 'timer' });
        }, options.timer);

        // If user clicks OK before timer, cancel the timer
        modalPromise.then((result) => {
          if (_activeTimerHandle) {
            clearTimeout(_activeTimerHandle);
            _activeTimerHandle = null;
          }
          resolve(result);
        });
      });
    }

    // Call didOpen callback if provided (for non-timer modals)
    if (typeof options.didOpen === 'function') {
      setTimeout(() => {
        try { options.didOpen(); } catch (_) { /* ignore */ }
      }, 0);
    }

    if (options.showCancelButton) {
      return DoctorModalService.confirmModal(options);
    } else {
      return DoctorModalService.showModal(options);
    }
  },

  // Stub for Swal.showLoading() — called by 10+ pages inside didOpen callbacks
  showLoading: () => {
    // No-op: the DoctorConfirmModal doesn't support a loading spinner overlay,
    // but this prevents TypeError crashes across the portal.
  },

  // Stub for Swal.hideLoading()
  hideLoading: () => {
    // No-op stub
  },

  // Close any active modal programmatically
  close: () => {
    if (_activeTimerHandle) {
      clearTimeout(_activeTimerHandle);
      _activeTimerHandle = null;
    }
    // Trigger the cancel action on the current modal to close it
    if (DoctorModalService.showModal) {
      try {
        // Access the close function from the context if available
        const closeBtn = document.querySelector('[data-swal-close]');
        if (closeBtn) closeBtn.click();
      } catch (_) { /* ignore */ }
    }
  },

  // Stub for Swal.isVisible()
  isVisible: () => {
    return false;
  },

  // Stub for Swal.getPopup()
  getPopup: () => {
    return null;
  },

  // Stub for Swal.update() — used to update title/text of open modal
  update: () => {
    // No-op stub
  }
};

export default DoctorSwal;
