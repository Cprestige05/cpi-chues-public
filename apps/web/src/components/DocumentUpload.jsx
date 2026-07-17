import React, { useRef, useState } from 'react';
import { UploadCloud, X, FileText, CheckCircle } from 'lucide-react';
import compressImage from '@/lib/compressImage.js';

const DocumentUpload = ({ label, description, accept, onFileSelect, file }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const validateAndProcessFile = async (selectedFile) => {
    setError('');
    if (!selectedFile) return;

    // Check type
    const acceptedTypes = accept.split(',').map(t => t.trim());
    const fileExt = '.' + selectedFile.name.split('.').pop().toLowerCase();
    const isTypeValid = acceptedTypes.some(type =>
      selectedFile.type.match(type.replace('*', '.*')) || fileExt === type
    );

    if (!isTypeValid) {
      setError(`Format non supporté. Formats acceptés : ${accept}`);
      return;
    }

    // Compress image files automatically before passing to parent
    const processedFile = await compressImage(selectedFile);
    onFileSelect(processedFile);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files[0];
    validateAndProcessFile(droppedFile);
  };

  const handleChange = (e) => {
    const selectedFile = e.target.files[0];
    validateAndProcessFile(selectedFile);
  };

  const handleRemove = (e) => {
    e.stopPropagation();
    onFileSelect(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="mb-6">
      <label className="form-label">{label}</label>
      <div 
        className={`relative border-2 border-dashed rounded-xl p-6 text-center transition-colors cursor-pointer ${
          isDragging ? 'border-primary bg-primary/5' : 
          file ? 'border-green-500 bg-green-50' : 'border-border hover:border-primary/50 bg-input'
        }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !file && fileInputRef.current?.click()}
      >
        <input 
          type="file" 
          ref={fileInputRef} 
          className="hidden" 
          accept={accept}
          onChange={handleChange}
        />

        {file ? (
          <div className="flex items-center justify-between bg-white p-3 rounded-lg shadow-sm border border-green-200">
            <div className="flex items-center gap-3 overflow-hidden">
              <FileText className="text-green-600 shrink-0" size={24} />
              <div className="text-left truncate">
                <p className="text-sm font-bold text-foreground truncate">{file.name}</p>
                <p className="text-xs text-muted-foreground">{(file.size / 1024 / 1024).toFixed(2)} Mo</p>
              </div>
            </div>
            <button 
              type="button" 
              onClick={handleRemove}
              className="p-2 text-muted-foreground hover:text-destructive transition-colors"
            >
              <X size={20} />
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <UploadCloud className="text-muted-foreground mb-2" size={32} />
            <p className="text-sm font-medium text-foreground">
              Glissez-déposez votre fichier ici ou <span className="text-primary">parcourez</span>
            </p>
            <p className="text-xs text-muted-foreground">{description}</p>
          </div>
        )}
      </div>
      {error && <p className="text-sm text-destructive mt-2">{error}</p>}
    </div>
  );
};

export default DocumentUpload;