import React from 'react';

const TimelineStep = ({ number, title, duration, isLast }) => {
  return (
    <div className="relative flex flex-col items-center text-center group">
      {/* Connecting Line (Desktop) */}
      {!isLast && (
        <div className="hidden md:block absolute top-8 left-[60%] w-[80%] h-[2px] bg-border group-hover:bg-primary/30 transition-colors duration-300 z-0"></div>
      )}
      
      {/* Connecting Line (Mobile) */}
      {!isLast && (
        <div className="md:hidden absolute top-[60px] left-8 w-[2px] h-[40px] bg-border group-hover:bg-primary/30 transition-colors duration-300 z-0"></div>
      )}

      {/* Step Circle */}
      <div className="w-16 h-16 rounded-full bg-white border-4 border-secondary flex items-center justify-center text-xl font-bold text-primary shadow-sm z-10 mb-4 group-hover:scale-110 group-hover:border-primary/20 transition-all duration-300">
        {number}
      </div>

      {/* Content */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-border/50 w-full max-w-[240px] z-10">
        <h4 className="font-bold text-foreground mb-1">{title}</h4>
        <span className="inline-block px-2 py-1 bg-secondary text-primary text-xs font-bold rounded-md">
          {duration}
        </span>
      </div>
    </div>
  );
};

export default TimelineStep;