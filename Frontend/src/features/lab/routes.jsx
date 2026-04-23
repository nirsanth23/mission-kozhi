import React from "react";
import { Route, Navigate } from "react-router-dom";

import LabDashboard from "./pages/LabDashboard";
import LabTests from "./pages/LabTests";
import SampleCollection from "./pages/SampleCollection";
import TestProcessing from "./pages/TestProcessing";
import UploadReport from "./pages/UploadReport";
import TestDetails from "./pages/TestDetails";
import LabSettings from "./pages/LabSettings";
import LabAvailability from "./pages/LabAvailability";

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
		<>
			<Route
				path="/lab/dashboard"
				element={
					<RequireAuth>
						<LabDashboard />
					</RequireAuth>
				}
			/>

			<Route
				path="/lab/tests"
				element={
					<RequireAuth>
						<LabTests />
					</RequireAuth>
				}
			/>

			<Route
				path="/lab/sample-collection"
				element={
					<RequireAuth>
						<SampleCollection />
					</RequireAuth>
				}
			/>

			<Route
				path="/lab/test-processing"
				element={
					<RequireAuth>
						<TestProcessing />
					</RequireAuth>
				}
			/>

			<Route
				path="/lab/upload"
				element={
					<RequireAuth>
						<UploadReport />
					</RequireAuth>
				}
			/>

			<Route
				path="/lab/upload/:itemId"
				element={
					<RequireAuth>
						<UploadReport />
					</RequireAuth>
				}
			/>

			{/* placeholder inventory route (keeps parity with Sidebar) */}
			<Route
				path="/lab/inventory"
				element={
					<RequireAuth>
						<div className="p-6">Inventory page coming soon</div>
					</RequireAuth>
				}
			/>


			<Route
				path="/lab/requests/:id"
				element={
					<RequireAuth>
						<TestDetails />
					</RequireAuth>
				}
			/>

			<Route
				path="/lab/settings"
				element={
					<RequireAuth>
						<LabSettings />
					</RequireAuth>
				}
			/>

			<Route
				path="/lab/availability"
				element={
					<RequireAuth>
						<LabAvailability />
					</RequireAuth>
				}
			/>
		</>
	);
}

