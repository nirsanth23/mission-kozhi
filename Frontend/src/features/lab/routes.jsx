import React from "react";
import { Route, Navigate } from "react-router-dom";

import LabLayout from "./components/LabLayout";
import LabDashboard from "./pages/LabDashboard";
import LabTests from "./pages/LabTests";
import SampleCollection from "./pages/SampleCollection";
import SampleCollectionDetail from "./pages/SampleCollectionDetail";
import TestProcessing from "./pages/TestProcessing";
import UploadReport from "./pages/UploadReport";
import TestDetails from "./pages/TestDetails";
import LabSettings from "./pages/LabSettings";
import LabAvailability from "./pages/LabAvailability";
import LabInventory from "./pages/LabInventory";
import LabReports from "./pages/LabReports";
import ValidateRelease from "./pages/ValidateRelease";
import LabMessages from "./pages/LabMessages";

// Small local auth guard for the lab feature routes (frontend-only)
function RequireAuth({ children }) {
	const session =
		localStorage.getItem("hms_session") || sessionStorage.getItem("hms_session");

	if (!session) return <Navigate to="/login" replace />;

	return children;
}

// Export a function that returns Route elements so App.jsx can include them inside <Routes>
export default function LabRoutes() {
	return (
		<Route
			path="/lab"
			element={
				<RequireAuth>
					<LabLayout />
				</RequireAuth>
			}
		>
			<Route path="dashboard" element={<LabDashboard />} />
			<Route path="tests" element={<LabTests />} />
			<Route path="sample-collection" element={<SampleCollection />} />
			<Route path="sample-collection/:itemId" element={<SampleCollectionDetail />} />
			<Route path="test-processing" element={<TestProcessing />} />
			<Route path="upload" element={<UploadReport />} />
			<Route path="upload/:itemId" element={<UploadReport />} />
			<Route path="inventory" element={<LabInventory />} />
			<Route path="requests/:id" element={<TestDetails />} />
			<Route path="settings" element={<LabSettings />} />
			<Route path="availability" element={<LabAvailability />} />
			<Route path="reports-archive" element={<LabReports />} />
			<Route path="validate-release" element={<ValidateRelease />} />
			<Route path="validate-release/:itemId" element={<ValidateRelease />} />
			<Route path="messages" element={<LabMessages />} />
		</Route>
	);
}
