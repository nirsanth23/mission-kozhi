import React, { createContext, useContext, useState, useCallback } from "react";

const ModalContext = createContext();

export const useModal = () => {
  const context = useContext(ModalContext);
  if (!context) {
    throw new Error("useModal must be used within a ModalProvider");
  }
  return context;
};

export const ModalProvider = ({ children }) => {
  const [modalState, setModalState] = useState({
    isOpen: false,
    type: null, // "confirm" | "prompt"
    title: "",
    message: "",
    defaultValue: "",
    confirmText: "Confirm",
    cancelText: "Cancel",
    resolve: null,
  });

  const [promptValue, setPromptValue] = useState("");

  const close = useCallback(() => {
    setModalState((prev) => ({ ...prev, isOpen: false }));
  }, []);

  const confirm = useCallback(
    ({ title = "Confirm", message = "Are you sure?", confirmText = "Confirm", cancelText = "Cancel" }) => {
      return new Promise((resolve) => {
        setModalState({
          isOpen: true,
          type: "confirm",
          title,
          message,
          defaultValue: "",
          confirmText,
          cancelText,
          resolve: (val) => {
            resolve(val);
            close();
          },
        });
      });
    },
    [close]
  );

  const prompt = useCallback(
    ({ title = "Input Required", message = "", defaultValue = "", confirmText = "Submit", cancelText = "Cancel" }) => {
      return new Promise((resolve) => {
        setPromptValue(defaultValue);
        setModalState({
          isOpen: true,
          type: "prompt",
          title,
          message,
          defaultValue,
          confirmText,
          cancelText,
          resolve: (val) => {
            resolve(val);
            close();
          },
        });
      });
    },
    [close]
  );

  const handleConfirm = () => {
    if (modalState.resolve) {
      modalState.resolve(modalState.type === "prompt" ? promptValue : true);
    }
  };

  const handleCancel = () => {
    if (modalState.resolve) {
      modalState.resolve(modalState.type === "prompt" ? null : false);
    }
  };

  return (
    <ModalContext.Provider value={{ confirm, prompt }}>
      {children}
      {modalState.isOpen && (
        <div className="fixed inset-0 bg-black/50 z-[9999] flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="bg-[#061E8A] text-white px-6 py-4">
              <h3 className="font-bold text-lg">{modalState.title}</h3>
            </div>
            <div className="p-6">
              <p className="text-gray-700 mb-4">{modalState.message}</p>
              {modalState.type === "prompt" && (
                <input
                  type="text"
                  value={promptValue}
                  onChange={(e) => setPromptValue(e.target.value)}
                  className="w-full rounded-xl border border-gray-300 px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-[#061E8A] focus:border-transparent transition"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleConfirm();
                  }}
                />
              )}
            </div>
            <div className="flex justify-end gap-3 px-6 py-4 bg-gray-50 border-t border-gray-100">
              <button
                onClick={handleCancel}
                className="px-5 py-2 rounded-xl text-gray-600 text-sm font-bold hover:bg-gray-200 transition"
              >
                {modalState.cancelText}
              </button>
              <button
                onClick={handleConfirm}
                className="px-5 py-2 rounded-xl bg-[#061E8A] text-white text-sm font-bold shadow hover:bg-[#041B83] transition"
              >
                {modalState.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}
    </ModalContext.Provider>
  );
};
