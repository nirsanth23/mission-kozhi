import { Route, Routes } from "react-router-dom";
import MainLayout from "./layouts/MainLayout.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Prescriptions from "./pages/Prescriptions.jsx";
import PrescriptionDetails from "./pages/PrescriptionDetails.jsx";
import Inventory from "./pages/Inventory.jsx";
import Medicines from "./pages/Medicines.jsx";
import MedicineDetails from "./pages/MedicineDetails.jsx";
import AddNewMedicine from "./pages/AddNewMedicine.jsx";
import EditMedicine from "./pages/EditMedicine.jsx";
import MedicineGroups from "./pages/MedicineGroups.jsx";
import MedicineGroupDetails from "./pages/MedicineGroupDetails.jsx";
import AddNewGroup from "./pages/AddNewGroup.jsx";
import ReportDetails from "./pages/ReportDetails.jsx";
import TransactionDetail from "./pages/TransactionDetail.jsx";
import Transactions from "./pages/Transactions.jsx";
import Settings from "./pages/Settings.jsx";
import ProfileSettings from "./pages/ProfileSettings.jsx";
import EditGroup from "./pages/EditGroup.jsx";
import AddMedicineStock from "./pages/AddMedicineStock.jsx";
import ExpiredMedicines from "./pages/ExpiredMedicines.jsx";
import LowStockMedicines from "./pages/LowStockMedicines.jsx";
import Notifications from "./pages/Notifications.jsx";
import AddNewSupplier from "./pages/AddNewSupplier.jsx";
import Suppliers from "./pages/Suppliers.jsx";

// Providers
import { MedicineProvider } from "./context/MedicineContext.jsx";
import { PrescriptionProvider } from "./context/PrescriptionContext.jsx";
import { MedicineGroupProvider } from "./context/MedicineGroupContext.jsx";

export default function PharmacistRoutes() {
    return (
        <Route
            element={
                <MedicineProvider>
                    <PrescriptionProvider>
                        <MedicineGroupProvider>
                            <MainLayout />
                        </MedicineGroupProvider>
                    </PrescriptionProvider>
                </MedicineProvider>
            }
        >
            <Route path="/pharmacist" element={<Dashboard />} />
            <Route path="/prescriptions" element={<Prescriptions />} />
            <Route path="/prescription/:pid" element={<PrescriptionDetails />} />
            <Route path="/inventory" element={<Inventory />} />
            <Route path="/medicines" element={<Medicines />} />
            <Route path="/medicines/:medicineId" element={<MedicineDetails />} />
            <Route path="/medicines/new" element={<AddNewMedicine />} />
            <Route path="/inventory/suppliers" element={<Suppliers />} />
            <Route path="/inventory/suppliers/new" element={<AddNewSupplier />} />
            <Route path="/medicines/:medicineId/edit" element={<EditMedicine />} />
            <Route path="/medicine-groups" element={<MedicineGroups />} />
            <Route path="/medicine-groups/:groupName" element={<MedicineGroupDetails />} />
            <Route path="/medicine-groups/new" element={<AddNewGroup />} />
            <Route path="/report-details" element={<ReportDetails />} />
            <Route path="/report-details/:id" element={<TransactionDetail />} />
            <Route path="/pharmacist/transactions" element={<Transactions />} />
            <Route path="/pharmacist/transactions/:id" element={<TransactionDetail />} />
            <Route path="/transactions" element={<Transactions />} />
            <Route path="/transactions/:id" element={<TransactionDetail />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/settings/profile" element={<ProfileSettings />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/pharmacist/notifications" element={<Notifications />} />
            <Route path="/medicine-groups/:groupId/edit" element={<EditGroup />} />
            <Route path="/medicines/:medicineId/add-stock" element={<AddMedicineStock />} />
            <Route path="/low-stocks" element={<LowStockMedicines />} />
            <Route path="/expired-medicines" element={<ExpiredMedicines />} />
        </Route>
    );
}