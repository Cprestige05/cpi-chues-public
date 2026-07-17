import React from 'react';
import { CheckCircle2, Circle, Calendar as CalendarIcon } from 'lucide-react';
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const ConstructionPhaseBlock = ({ 
  phaseKey, 
  title, 
  isCompleted, 
  onToggle, 
  progressPercent, 
  onProgressChange,
  estimatedDate,
  onDateChange
}) => {
  return (
    <div className={`flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl border transition-colors ${isCompleted ? 'bg-success/5 border-success/20' : 'bg-card border-border'}`}>
      <div className="flex items-center gap-4 mb-4 sm:mb-0">
        <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${isCompleted ? 'bg-success text-white' : 'bg-secondary text-muted-foreground'}`}>
          {isCompleted ? <CheckCircle2 size={20} /> : <Circle size={20} />}
        </div>
        <div>
          <h4 className={`font-bold ${isCompleted ? 'text-success' : 'text-foreground'}`}>{title}</h4>
          <p className="text-sm text-muted-foreground">
            {isCompleted ? 'Étape terminée' : 'En attente ou en cours'}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-6 sm:ml-auto">
        {/* Extra inputs based on phase */}
        {!isCompleted && phaseKey === 'grosOeuvre' && (
          <div className="flex items-center gap-2">
            <Label htmlFor="progress" className="text-sm text-muted-foreground whitespace-nowrap">Avancement:</Label>
            <div className="relative w-20">
              <Input 
                id="progress"
                type="number" 
                min="0" 
                max="100" 
                value={progressPercent || 0} 
                onChange={(e) => onProgressChange(Number(e.target.value))}
                className="pr-6 h-9"
              />
              <span className="absolute right-2 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">%</span>
            </div>
          </div>
        )}

        {!isCompleted && phaseKey === 'livraison' && (
          <div className="flex items-center gap-2">
            <CalendarIcon size={16} className="text-muted-foreground" />
            <Input 
              type="date" 
              value={estimatedDate || ''} 
              onChange={(e) => onDateChange(e.target.value)}
              className="h-9 w-auto"
            />
          </div>
        )}

        <div className="flex items-center gap-2 border-l border-border pl-6">
          <Label htmlFor={`toggle-${phaseKey}`} className="text-sm font-medium cursor-pointer">
            {isCompleted ? 'Terminé' : 'Marquer terminé'}
          </Label>
          <Switch 
            id={`toggle-${phaseKey}`}
            checked={isCompleted} 
            onCheckedChange={onToggle} 
          />
        </div>
      </div>
    </div>
  );
};

export default ConstructionPhaseBlock;