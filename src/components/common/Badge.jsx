export default function Badge({ variant, children }) {
  const map = {
    normal: "bg-[#27AE60] text-white",
    critical: "bg-[#EB3B3B] text-white",
    missed: "bg-[#E89C1D] text-white",
    approved: "bg-[#27AE60] text-white",
    rejected: "bg-[#EB3B3B] text-white",
    pending: "bg-[#E89C1D] text-white",
  };
  return (
    <span className={`px-4 py-2 rounded-full text-sm font-semibold ${map[variant] || "bg-gray-200"}`}>
      {children}
    </span>
  );
}
