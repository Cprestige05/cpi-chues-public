
import React from 'react';
import { Check } from 'lucide-react';

const STEPS = [
  'Nouveau',
  'En traitement',
  'Pré-approuvé',
  'Accord CBAO',
  'Signé',
  'Commande créée'
];

const RegistrationStatusStepper = ({ currentStatus }) => {
  const currentIndex = STEPS.indexOf(currentStatus) !== -1 ? STEPS.indexOf(currentStatus) : 0;

  return (
    <div className="w-full py-6">
      <div className="flex items-center justify-between relative">
        {/* Background Line */}
        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-1 bg-muted rounded-full z-0"></div>
        
        {/* Progress Line */}
        <div 
          className="absolute left-0 top-1/2 -translate-y-1/2 h-1 bg-primary rounded-full z-0 transition-all duration-500"
          style={{ width: `${(currentIndex / (STEPS.length - 1)) * 100}%` }}
        ></div>

        {STEPS.map((step, index) => {
          const isCompleted = index < currentIndex;
          const isCurrent = index === currentIndex;
          const isFuture = index > currentIndex;

          return (
            <div key={step} className="relative z-10 flex flex-col items-center gap-2">
              <div 
                className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold border-2 transition-colors duration-300 ${
                  isCompleted 
                    ? 'bg-green-500 border-green-500 text-white' 
                    : isCurrent 
                      ? 'bg-primary border-primary text-primary-foreground shadow-md ring-4 ring-primary/20' 
                      : 'bg-card border-muted text-muted-foreground'
                }`}
              >
                {isCompleted ? <Check size={18} strokeWidth={3} /> : index + 1}
              </div>
              <span className={`text-xs font-medium absolute -bottom-6 whitespace-nowrap ${
                isCurrent ? 'text-primary font-bold' : 'text-muted-foreground'
              }`}>
                {step}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default RegistrationStatusStepper;
