import { useState } from 'react';

export const useFormValidation = () => {
  const [errors, setErrors] = useState({});

  const validateEmail = (email) => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
  };

  const validatePhone = (phone) => {
    // Basic validation for international or local format
    const re = /^\+?[0-9\s-]{8,15}$/;
    return re.test(phone);
  };

  const validateIPN = (ipn) => {
    return ipn && ipn.length >= 5;
  };

  const validateRequired = (value) => {
    return value !== null && value !== undefined && value.toString().trim() !== '';
  };

  const validateFileSize = (file, maxSizeMB) => {
    if (!file) return true;
    return file.size <= maxSizeMB * 1024 * 1024;
  };

  const validateFileType = (file, allowedTypes) => {
    if (!file) return true;
    return allowedTypes.includes(file.type);
  };

  return {
    errors,
    setErrors,
    validateEmail,
    validatePhone,
    validateIPN,
    validateRequired,
    validateFileSize,
    validateFileType
  };
};