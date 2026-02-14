import NurseLayout from "../../components/layout/NurseLayout";

export default function NurseSettings() {
  return (
    <NurseLayout title="Settings">
      <div className="bg-white rounded-2xl border shadow-sm p-8">
        <div className="text-lg font-semibold mb-2">Settings (Temporary)</div>
        <div className="text-gray-600">
          Later you will finalize this screen. For now this is a placeholder page.
        </div>
      </div>
    </NurseLayout>
  );
}
