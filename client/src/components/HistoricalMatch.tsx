import { Clock, TrendingUp, ChevronRight } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useLanguage } from '@/contexts/LanguageContext';
import { t } from '@/lib/i18n';

interface HistoricalMatchProps {
  matchCount: number;
  lastVerified: Date;
  averageFIS?: number;
  onViewRelated?: () => void;
}

export function HistoricalMatch({ matchCount, lastVerified, averageFIS, onViewRelated }: HistoricalMatchProps) {
  const { language } = useLanguage();
  
  const getTimeDiff = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    
    if (days > 0) {
      return language === 'id' ? `${days} hari yang lalu` : `${days} days ago`;
    }
    return language === 'id' ? `${hours} jam yang lalu` : `${hours} hours ago`;
  };

  return (
    <Card className="bg-primary/5 border-primary/20 shadow-md">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <TrendingUp className="w-5 h-5 text-primary" />
            </div>
            
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">
                {t('similarClaim', language)} <span className="text-primary font-bold">{matchCount}</span> {t('times', language)}
              </p>
              
              <div className="flex items-center gap-4 text-xs text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  <span>{t('lastVerified', language)}: {getTimeDiff(lastVerified)}</span>
                </div>
                
                {averageFIS && (
                  <Badge variant="secondary" className="text-xs">
                    Avg FIS: {Math.round(averageFIS)}
                  </Badge>
                )}
              </div>
            </div>
          </div>
          
          <Button
            variant="ghost"
            size="sm"
            onClick={onViewRelated}
            className="gap-1"
            data-testid="button-view-related"
          >
            {t('viewRelated', language)}
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
        
        {/* Visual Timeline */}
        <div className="mt-4 flex items-center gap-1">
          {Array.from({ length: Math.min(10, matchCount) }).map((_, i) => (
            <div
              key={i}
              className="h-1 flex-1 rounded-full bg-primary/20"
              style={{
                opacity: 1 - (i * 0.08),
              }}
            />
          ))}
          {matchCount > 10 && (
            <span className="text-xs text-muted-foreground ml-2">+{matchCount - 10}</span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}