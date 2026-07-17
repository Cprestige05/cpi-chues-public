import React from 'react';
import { Link } from 'react-router-dom';

const CTAButton = ({ to, children, variant = 'primary', className = '', icon: Icon, ...props }) => {
  const baseClasses = "px-6 py-3 md:px-8 md:py-4 text-base md:text-lg shadow-sm flex items-center gap-2";
  
  const variants = {
    primary: "btn-primary",
    secondary: "btn-secondary",
    outline: "btn-outline",
    outlineWhite: "btn-outline-white"
  };

  const classes = `${variants[variant]} ${baseClasses} ${className}`;

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {children}
        {Icon && <Icon size={20} />}
      </Link>
    );
  }

  return (
    <button className={classes} {...props}>
      {children}
      {Icon && <Icon size={20} />}
    </button>
  );
};

export default CTAButton;