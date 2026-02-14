export default function Topbar() {
  return (
    <header className="h-16 bg-white border-b flex items-center justify-end px-6 gap-6">
      <button className="text-xl">🔔</button>
      <button className="flex items-center gap-2">
        <span className="font-semibold">User</span>
        <span className="text-xl">👤</span>
        <span>▾</span>
      </button>
    </header>
  );
}
