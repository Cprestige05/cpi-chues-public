
import React from 'react';

const HeroSection = ({ title, subtitle, breadcrumb }) => {
  return (
    <div 
      className="relative overflow-hidden w-full pt-[calc(68px+32px)] px-[24px] pb-[40px] md:pt-[calc(68px+48px)] md:px-[80px] md:pb-[60px]"
      style={{
        background: 'linear-gradient(160deg, #1A0300 0%, #380800 40%, #6B1500 100%)'
      }}
    >
      {/* Decorative circle */}
      <div 
        className="absolute rounded-full pointer-events-none"
        style={{
          bottom: '-40px',
          right: '-40px',
          width: '320px',
          height: '320px',
          border: '1px solid rgba(191,147,64,.07)'
        }}
      />
      
      <div className="relative z-10 max-w-7xl mx-auto">
        {breadcrumb && (
          <div 
            className="flex items-center flex-wrap mb-4 font-body uppercase tracking-wider"
            style={{ gap: '8px', fontSize: '11px', color: 'rgba(255,255,255,.5)' }}
          >
            {breadcrumb}
          </div>
        )}
        
        <h1 
          className="font-display text-white font-bold m-0 p-0"
          style={{ 
            fontSize: 'clamp(32px, 5vw, 52px)',
            lineHeight: '1.1'
          }}
        >
          {title}
        </h1>
        
        {subtitle && (
          <p 
            className="font-body mt-4 mb-0"
            style={{ 
              fontSize: '15px', 
              color: 'rgba(255,255,255,.6)',
              maxWidth: '600px'
            }}
          >
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
};

export default HeroSection;
