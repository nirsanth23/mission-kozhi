import React, { useState, useRef } from "react";
import { Camera, UploadCloud, X, User } from "lucide-react";
import { getSession } from "../../auth/services/authService";
import Swal from 'sweetalert2';

export default function PatientProfilePicModal({ isOpen, onClose, onSuccess }) {
  const [selectedImage, setSelectedImage] = useState(null);
  const [base64Image, setBase64Image] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file size and type if needed
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(URL.createObjectURL(file));
        setBase64Image(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleSave = async () => {
    if (!base64Image) return;
    
    setIsLoading(true);
    try {
      const session = getSession();
      const res = await fetch("/api/patient-portal/profile-picture", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session?.token}`
        },
        body: JSON.stringify({ profilePic: base64Image })
      });
      
      if (!res.ok) throw new Error("API failed");
      
      // Update session locally
      const local = localStorage.getItem("hms_session");
      const sess = sessionStorage.getItem("hms_session");
      if (local) {
        const s = JSON.parse(local);
        s.profilePic = base64Image;
        localStorage.setItem("hms_session", JSON.stringify(s));
      } else if (sess) {
        const s = JSON.parse(sess);
        s.profilePic = base64Image;
        sessionStorage.setItem("hms_session", JSON.stringify(s));
      }
      
      if (onSuccess) onSuccess(base64Image);
      onClose();
    } catch (error) {
      console.error("Failed to update profile picture:", error);
      Swal.fire("Failed to update profile picture. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSkip = async () => {
    setIsLoading(true);
    try {
      const session = getSession();
      const res = await fetch("/api/patient-portal/profile-picture", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session?.token}`
        },
        body: JSON.stringify({ profilePic: "DEFAULT" })
      });
      
      if (!res.ok) throw new Error("API failed");
      
      // Update session locally
      const local = localStorage.getItem("hms_session");
      const sess = sessionStorage.getItem("hms_session");
      if (local) {
        const s = JSON.parse(local);
        s.profilePic = "DEFAULT";
        localStorage.setItem("hms_session", JSON.stringify(s));
      } else if (sess) {
        const s = JSON.parse(sess);
        s.profilePic = "DEFAULT";
        sessionStorage.setItem("hms_session", JSON.stringify(s));
      }
      
      if (onSuccess) onSuccess("DEFAULT");
      onClose();
    } catch (error) {
      console.error("Failed to skip profile picture update:", error);
      Swal.fire("Failed to skip. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-sm animate-fade-in-up">
      <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl relative text-center">
        
        <div className="w-16 h-16 bg-blue-50 text-[#002094] rounded-full flex items-center justify-center mx-auto mb-4">
          <Camera className="w-8 h-8" />
        </div>
        
        <h3 className="text-xl font-black text-slate-800 mb-2">Welcome to your Portal!</h3>
        <p className="text-sm text-slate-500 font-medium mb-8">
          Personalize your experience by adding a profile picture. This helps your doctors recognize you easily.
        </p>

        {/* Upload Area */}
        <div 
          onClick={handleUploadClick}
          className="relative w-40 h-40 mx-auto rounded-full border-4 border-dashed border-slate-200 hover:border-[#002094] transition-colors cursor-pointer group flex items-center justify-center overflow-hidden mb-8"
        >
          {selectedImage ? (
            <img src={selectedImage} alt="Preview" className="w-full h-full object-cover" />
          ) : (
            <div className="flex flex-col items-center justify-center text-slate-400 group-hover:text-[#002094] transition-colors">
              <UploadCloud className="w-8 h-8 mb-2" />
              <span className="text-xs font-bold uppercase tracking-wider">Upload</span>
            </div>
          )}
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            accept="image/*" 
            className="hidden" 
          />
        </div>

        <div className="flex flex-col gap-3">
          <button
            onClick={handleSave}
            disabled={!base64Image || isLoading}
            className="w-full py-4 bg-[#002094] hover:bg-[#001773] text-white rounded-xl text-sm font-bold shadow-lg shadow-blue-500/10 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? "Saving..." : "Save Picture"}
          </button>
          
          <button
            onClick={handleSkip}
            disabled={isLoading}
            className="w-full py-4 border border-slate-200 hover:bg-slate-50 text-slate-500 hover:text-slate-700 rounded-xl text-sm font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Skip for now
          </button>
        </div>
      </div>
    </div>
  );
}
