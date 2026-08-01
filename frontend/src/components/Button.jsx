import React, { useContext } from 'react';
import { AppContext } from '../context/AppContext';

export const Button = ({
  children,
  onClick,
  type = 'button',
  variant = 'primary', // 'primary', 'secondary', 'danger'
  speakText = '',
  className = '',
  disabled = false,
  ...props
}) => {
  const { elderlyMode, speak } = useContext(AppContext);

  // Trigger speech synthesis on mouse enter or focus (if voice assist is applicable)
  const handleMouseEnter = () => {
    if (elderlyMode && speakText) {
      speak(speakText);
    }
  };

  const handleFocus = () => {
    if (elderlyMode && speakText) {
      speak(speakText);
    }
  };

  // Base and variance classes
  let baseStyles = 'font-semibold rounded-xl transition duration-200 outline-none flex items-center justify-center';
  
  let layoutStyles = elderlyMode 
    ? 'px-8 py-5 text-2xl border-4 shadow-lg focus:ring-4 focus:ring-yellow-400' 
    : 'px-6 py-3 text-base shadow-sm focus:ring-2 focus:ring-green-400';

  let variantStyles = '';

  if (elderlyMode) {
    // High contrast black & yellow themes for elder accessibility
    switch (variant) {
      case 'primary':
        variantStyles = 'bg-black text-yellow-300 border-yellow-300 hover:bg-yellow-400 hover:text-black';
        break;
      case 'secondary':
        variantStyles = 'bg-white text-black border-black hover:bg-black hover:text-white';
        break;
      case 'danger':
        variantStyles = 'bg-red-700 text-white border-white hover:bg-red-900';
        break;
      default:
        variantStyles = 'bg-black text-yellow-300 border-yellow-300';
    }
  } else {
    // Elegant modern styles
    switch (variant) {
      case 'primary':
        variantStyles = 'bg-green-600 text-white hover:bg-green-700 shadow-green-100';
        break;
      case 'secondary':
        variantStyles = 'bg-gray-100 text-gray-800 hover:bg-gray-200';
        break;
      case 'danger':
        variantStyles = 'bg-red-500 text-white hover:bg-red-600';
        break;
      default:
        variantStyles = 'bg-green-600 text-white hover:bg-green-700';
    }
  }

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      onMouseEnter={handleMouseEnter}
      onFocus={handleFocus}
      className={`${baseStyles} ${layoutStyles} ${variantStyles} ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};
export default Button;
