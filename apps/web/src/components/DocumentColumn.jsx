import React from 'react';
import { CheckCircle2 } from 'lucide-react';

const DocumentColumn = ({ title, items, icon: Icon }) => {
  return (
    <div className="bg-secondary/50 rounded-2xl p-8 h-full border border-border/50">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-3 bg-white rounded-lg text-primary shadow-sm">
          <Icon size={24} />
        </div>
        <h3 className="text-xl font-bold text-foreground">{title}</h3>
      </div>
      <ul className="space-y-4">
        {items.map((item, index) => (
          <li key={index} className="flex items-start gap-3">
            <CheckCircle2 size={20} className="text-primary shrink-0 mt-0.5" />
            <span className="text-foreground font-medium">{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default DocumentColumn;