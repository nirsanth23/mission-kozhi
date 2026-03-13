import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import "./index.css";

import { MedicineProvider } from "./features/pharmacist/context/MedicineContext.jsx";
import { PrescriptionProvider } from "./features/pharmacist/context/PrescriptionContext.jsx";
import { MedicineGroupProvider } from "./features/pharmacist/context/MedicineGroupContext.jsx";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <MedicineProvider>
        <PrescriptionProvider>
            <MedicineGroupProvider>
          <App />
            </MedicineGroupProvider>
        </PrescriptionProvider>
      </MedicineProvider>
    </BrowserRouter>
  </React.StrictMode>
);
