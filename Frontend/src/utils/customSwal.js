import Swal from "sweetalert2";

/**
 * Custom SweetAlert2 configured to match ConfirmDeleteModal.jsx design
 * - Rounded 2xl card with clean border
 * - Native draw-in animated stroke icons
 * - Smooth cubic-bezier entrance & exit transitions
 * - Modern Tailwind styling
 */
export const customSwal = Swal.mixin({
  customClass: {
    popup: "hms-swal-popup",
    title: "swal2-title",
    htmlContainer: "swal2-html-container",
    confirmButton: "bg-[#061E8A] hover:bg-[#04155f] text-white py-2.5 px-6 rounded-xl text-xs font-bold shadow-md transition-all cursor-pointer",
    cancelButton: "bg-white border border-slate-200 text-slate-600 py-2.5 px-6 rounded-xl text-xs font-bold shadow-sm hover:bg-slate-50 transition-all cursor-pointer",
    actions: "swal2-actions",
  },
  buttonsStyling: false,
  backdrop: "rgba(15, 23, 42, 0.4)",
  showClass: {
    popup: "hms-swal-show",
    backdrop: "hms-swal-backdrop-show",
  },
  hideClass: {
    popup: "hms-swal-hide",
    backdrop: "hms-swal-backdrop-hide",
  },
});

// Shorthand helpers for direct replacement of toast.success / toast.error
customSwal.success = (titleOrMsg, text) => {
  const isSingle = !text;
  return customSwal.fire({
    icon: "success",
    title: isSingle ? titleOrMsg : titleOrMsg,
    html: isSingle ? undefined : `<span class="text-xs text-slate-500 font-medium">${text}</span>`,
    showConfirmButton: false,
    timer: 2000,
    timerProgressBar: false,
  });
};

customSwal.error = (titleOrMsg, text) => {
  const isSingle = !text;
  return customSwal.fire({
    icon: "error",
    title: isSingle ? "Action Failed" : titleOrMsg,
    html: isSingle ? `<span class="text-xs text-slate-500 font-medium">${titleOrMsg}</span>` : `<span class="text-xs text-slate-500 font-medium">${text}</span>`,
    showConfirmButton: false,
    timer: 2500,
    timerProgressBar: false,
  });
};

customSwal.warning = (titleOrMsg, text) => {
  const isSingle = !text;
  return customSwal.fire({
    icon: "warning",
    title: isSingle ? "Warning" : titleOrMsg,
    html: isSingle ? `<span class="text-xs text-slate-500 font-medium">${titleOrMsg}</span>` : `<span class="text-xs text-slate-500 font-medium">${text}</span>`,
    showConfirmButton: false,
    timer: 2500,
    timerProgressBar: false,
  });
};

customSwal.info = (titleOrMsg, text) => {
  const isSingle = !text;
  return customSwal.fire({
    icon: "info",
    title: isSingle ? "Notice" : titleOrMsg,
    html: isSingle ? `<span class="text-xs text-slate-500 font-medium">${titleOrMsg}</span>` : `<span class="text-xs text-slate-500 font-medium">${text}</span>`,
    showConfirmButton: false,
    timer: 2000,
    timerProgressBar: false,
  });
};

export default customSwal;
