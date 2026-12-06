import React, { useState, useEffect } from 'react';
import { FaCheckCircle, FaExclamationTriangle, FaInfoCircle, FaTimes } from 'react-icons/fa';

const Popup = ({ type, message, duration = 3000, onClose }) => {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false);
      if (onClose) onClose();
    }, duration);

    return () => clearTimeout(timer);
  }, [duration, onClose]);

  if (!isVisible) return null;

  const styles = {
    success: {
      bg: "bg-green-500",
      icon: <FaCheckCircle className="text-white text-xl" />,
      border: "border-green-600"
    },
    error: {
      bg: "bg-red-500",
      icon: <FaExclamationTriangle className="text-white text-xl" />,
      border: "border-red-600"
    },
    info: {
      bg: "bg-blue-500",
      icon: <FaInfoCircle className="text-white text-xl" />,
      border: "border-blue-600"
    },
    warning: {
      bg: "bg-yellow-500",
      icon: <FaExclamationTriangle className="text-white text-xl" />,
      border: "border-yellow-600"
    }
  };

  const currentStyle = styles[type] || styles.success;

  return (
    <div className="fixed top-20 right-4 z-50 animate-slide-in">
      <div className={`${currentStyle.bg} text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-3 min-w-[280px] max-w-md border-l-4 ${currentStyle.border}`}>
        {currentStyle.icon}
        <p className="text-sm font-medium flex-1">{message}</p>
        <button 
          onClick={() => {
            setIsVisible(false);
            if (onClose) onClose();
          }}
          className="text-white/70 hover:text-white transition"
        >
          <FaTimes />
        </button>
      </div>
    </div>
  );
};

export default Popup;