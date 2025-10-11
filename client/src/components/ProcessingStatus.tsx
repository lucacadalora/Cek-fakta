import { CheckCircle, Loader2 } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { t } from '@/lib/i18n';
import { Card } from '@/components/ui/card';

interface ProcessingStep {
  key: 'analyzing' | 'searching' | 'verifying' | 'complete';
  status: 'pending' | 'active' | 'complete';
}

interface ProcessingStatusProps {
  steps: ProcessingStep[];
}

export function ProcessingStatus({ steps }: ProcessingStatusProps) {
  const { language } = useLanguage();

  return (
    <Card className="w-full max-w-2xl mx-auto p-6 shadow-lg">
      <div className="space-y-4">
        {steps.map((step, index) => (
          <div key={step.key} className="flex items-center gap-4">
            <div className="relative">
              {step.status === 'complete' ? (
                <CheckCircle className="w-6 h-6 text-chart-2" />
              ) : step.status === 'active' ? (
                <div className="relative">
                  <Loader2 className="w-6 h-6 text-primary animate-spin" />
                  <div className="absolute inset-0 w-6 h-6 bg-primary/20 rounded-full animate-ping" />
                </div>
              ) : (
                <div className="w-6 h-6 rounded-full border-2 border-muted" />
              )}
              
              {index < steps.length - 1 && (
                <div className={`absolute top-8 left-[11px] w-0.5 h-8 ${
                  step.status === 'complete' ? 'bg-chart-2' : 'bg-muted'
                }`} />
              )}
            </div>
            
            <div className="flex-1">
              <p className={`font-medium transition-colors ${
                step.status === 'active' ? 'text-primary' : 
                step.status === 'complete' ? 'text-foreground' : 'text-muted-foreground'
              }`}>
                {t(step.key, language)}
              </p>
              
              {step.status === 'active' && (
                <div className="mt-2 h-1 w-full bg-muted rounded-full overflow-hidden">
                  <div className="h-full bg-primary rounded-full animate-progress" />
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}