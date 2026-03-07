import React from "react";
import { BrowserRouter } from "react-router-dom";
import ReceptionistLayout from "./features/receiptionist/routes";

function App() {
  return (
    <BrowserRouter>
      <ReceptionistLayout />
    </BrowserRouter>
  );
}

export default App;
