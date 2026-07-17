import React from 'react';

const AdvantageBlock = ({ icon: Icon, title, description }) => {
  return (
    <div className="flex gap-4 items-start">
      <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-secondary flex items-center justify-center text-primary">
        <Icon size={24} />
      </div>
      <div>
        <h4 className="text-lg font-bold text-foreground mb-2">{title}</h4>
        <p className="text-muted-foreground leading-relaxed">{description}</p>
      </div>
    </div>
  );
};

export default AdvantageBlock;