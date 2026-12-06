import React from 'react';
import { FaExclamationTriangle, FaTimes } from 'react-icons/fa';

const ConfirmModal = ({ isOpen, onClose, onConfirm, title, message, confirmText = "Confirm", cancelText = "Cancel", type = "danger" }) => {
  if (!isOpen) return null;

  const typeStyles = {
    danger: {
      icon: "text-red-500",
      button: "bg-red-500 hover:bg-red-600",
      border: "border-red-200"
    },
    warning: {
      icon: "text-yellow-500",
      button: "bg-yellow-500 hover:bg-yellow-600",
      border: "border-yellow-200"
    },
    info: {
      icon: "text-blue-500",
      button: "bg-blue-500 hover:bg-blue-600",
      border: "border-blue-200"
    },
    success: {
      icon: "text-green-500",
      button: "bg-green-500 hover:bg-green-600",
      border: "border-green-200"
    }
  };

  const currentStyle = typeStyles[type] || typeStyles.danger;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-xl animate-fade-in">
        <div className="flex justify-between items-center p-5 border-b">
          <h2 className="text-xl font-bold text-gray-800">{title}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition">
            <FaTimes />
          </button>
        </div>
        
        <div className="p-5">
          <div className="flex items-center gap-3 mb-4">
            <FaExclamationTriangle className={`text-2xl ${currentStyle.icon}`} />
            <p className="text-gray-600">{message}</p>
          </div>
          
          <div className="flex gap-3">
            <button
              onClick={onConfirm}
              className={`flex-1 ${currentStyle.button} text-white py-2 rounded-xl font-semibold transition`}
            >
              {confirmText}
            </button>
            <button
              onClick={onClose}
              className="flex-1 border border-gray-300 text-gray-600 py-2 rounded-xl hover:bg-gray-50 transition"
            >
              {cancelText}
            </button>      
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;