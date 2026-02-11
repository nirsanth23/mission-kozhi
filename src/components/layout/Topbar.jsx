export default function Topbar() {
  return (
    <header className="h-16 bg-white border-b flex items-center justify-between px-6">
      <div className="font-semibold text-gray-700">Dashboard</div>

      <div className="flex items-center gap-4">
        <button className="w-9 h-9 rounded-full hover:bg-gray-100 flex items-center justify-center">
          🔔
        </button>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600">User</span>
          <div className="w-9 h-9 rounded-full bg-gray-200" />
          <span className="text-gray-500">▾</span>
        </div>
      </div>
    </header>
  );
}
