import React from 'react';

const NirnayLogo = ({ className = "h-8 w-8", color = "white" }) => {
  return (
    <svg 
      viewBox="0 0 100 100" 
      className={className}
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
    >
      <path 
        d="M20 20 L20 80 L32 80 L32 42 L58 80 L70 80 L70 20 L58 20 L58 58 L32 20 Z" 
        fill={color}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export default NirnayLogo;