const STORAGE_KEY = 'doctor_patient_notes_v1';
const MAX_INLINE_FILE_BYTES = 2 * 1024 * 1024;

let memoryStore = {};
const transientFiles = new Map();

const safeParse = (value) => {
  try {
    return JSON.parse(value);
  } catch (_) {
    return {};
  }
};

const readStore = () => {
  if (typeof window === 'undefined') {
    return memoryStore;
  }

  try {
    const parsed = safeParse(window.localStorage.getItem(STORAGE_KEY));
    if (parsed && typeof parsed === 'object') {
      memoryStore = parsed;
      return parsed;
    }
  } catch (_) {
    // Ignore storage access errors and fall back to memory.
  }

  return memoryStore;
};

const writeStore = (store) => {
  memoryStore = store;

  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch (_) {
    // Keep in-memory copy if localStorage is blocked/full.
  }
};

const fileToDataUrl = (file) => {
  if (!file) {
    return Promise.resolve(null);
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
};

const normalizeAttachment = async (file) => {
  const attachmentId = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  let fileDataUrl = null;

  if (file && file.size <= MAX_INLINE_FILE_BYTES) {
    try {
      fileDataUrl = await fileToDataUrl(file);
    } catch (_) {
      fileDataUrl = null;
    }
  }

  if (file && !fileDataUrl && typeof URL !== 'undefined' && URL.createObjectURL) {
    transientFiles.set(attachmentId, URL.createObjectURL(file));
  }

  return {
    id: attachmentId,
    fileName: file?.name || null,
    fileType: file?.type || null,
    fileDataUrl,
  };
};

export const addPatientNote = async ({ patientId, patientName, noteText, file, attachments = [] }) => {
  const cleanNote = (noteText || '').trim();
  const recordId = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const files = Array.isArray(attachments) && attachments.length > 0
    ? attachments.map((attachment) => attachment.file).filter(Boolean)
    : file
      ? [file]
      : [];

  const normalizedAttachments = [];
  for (const item of files) {
    normalizedAttachments.push(await normalizeAttachment(item));
  }

  const newRecord = {
    id: recordId,
    createdAt: new Date().toISOString(),
    patientId: String(patientId),
    patientName: patientName || '',
    noteText: cleanNote,
    attachments: normalizedAttachments,
    fileName: normalizedAttachments[0]?.fileName || file?.name || null,
    fileType: normalizedAttachments[0]?.fileType || file?.type || null,
    fileDataUrl: normalizedAttachments[0]?.fileDataUrl || null,
  };

  const store = readStore();
  const key = String(patientId);
  const patientNotes = Array.isArray(store[key]) ? store[key] : [];

  store[key] = [newRecord, ...patientNotes];
  writeStore(store);

  return newRecord;
};

export const getPatientNotes = (patientId) => {
  const store = readStore();
  const key = String(patientId);
  const notes = Array.isArray(store[key]) ? store[key] : [];

  return notes.map((item) => {
    const attachments = Array.isArray(item.attachments) && item.attachments.length > 0
      ? item.attachments.map((attachment) => {
          if (!attachment.fileDataUrl && transientFiles.has(attachment.id)) {
            return {
              ...attachment,
              fileDataUrl: transientFiles.get(attachment.id),
            };
          }

          return attachment;
        })
      : item.fileName || item.fileDataUrl
        ? [{
            id: `${item.id}_legacy`,
            fileName: item.fileName || null,
            fileType: item.fileType || null,
            fileDataUrl: item.fileDataUrl || null,
          }]
        : [];

    return {
      ...item,
      attachments,
    };
  });
};
