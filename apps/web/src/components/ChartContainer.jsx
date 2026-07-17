import React from 'react';

const ChartContainer = ({ title, children }) => {
  return (
    <div className="admin-card p-6 h-full flex flex-col">
      <h3 className="text-lg font-bold text-text-primary mb-6">{title}</h3>
      <div className="flex-grow min-h-[300px] w-full">
        {children}
      </div>
    </div>
  );
};

export default ChartContainer;