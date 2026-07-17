import React from 'react';
import { AlertCircle, ChevronRight } from 'lucide-react';

const AlertItem = ({ message, actionText, onClick, type = 'warning' }) => {
  const colors = {
    warning: 'text-[hsl(var(--warning))] bg-[hsl(var(--warning))/0.1]',
    danger: 'text-[hsl(var(--danger))] bg-[hsl(var(--danger))/0.1]',
    info: 'text-[hsl(var(--info))] bg-[hsl(var(--info))/0.1]',
  };

  return (
    <div className="flex items-center justify-between p-4 border-b border-border last:border-0 hover:bg-muted/50 transition-colors">
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-lg ${colors[type]}`}>
          <AlertCircle size={18} />
        </div>
        <p className="text-sm font-medium text-text-primary">{message}</p>
      </div>
      <button 
        onClick={onClick}
        className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
      >
        {actionText} <ChevronRight size={14} />
      </button>
    </div>
  );
};

export default AlertItem;