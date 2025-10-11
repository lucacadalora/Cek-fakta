import { ExternalLink, Archive, Hash, Calendar, Building2, CheckCircle, XCircle, HelpCircle } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useLanguage } from '@/contexts/LanguageContext';
import { t } from '@/lib/i18n';
import type { Citation, Snapshot } from '@shared/schema';

interface EvidenceCardProps {
  citation: Citation & {
    snapshot?: Snapshot;
  };
  stance?: 'entail' | 'contradict' | 'unknown';
}

export function EvidenceCard({ citation, stance }: EvidenceCardProps) {
  const { language } = useLanguage();
  
  const getStanceConfig = (stanceType?: string) => {
    switch (stanceType) {
      case 'entail':
        return {
          icon: CheckCircle,
          label: t('entails', language),
          className: 'text-chart-2 bg-chart-2/10 border-chart-2/20'
        };
      case 'contradict':
        return {
          icon: XCircle,
          label: t('contradicts', language),
          className: 'text-chart-4 bg-chart-4/10 border-chart-4/20'
        };
      default:
        return {
          icon: HelpCircle,
          label: t('unknown', language),
          className: 'text-muted-foreground bg-muted/10 border-muted/20'
        };
    }
  };

  const getTierBadge = (tier?: string) => {
    const tierConfig = {
      'T0': { label: 'Official', className: 'bg-primary/10 text-primary border-primary/20' },
      'T1': { label: 'Primary', className: 'bg-chart-2/10 text-chart-2 border-chart-2/20' },
      'T2': { label: 'Reputable', className: 'bg-chart-3/10 text-chart-3 border-chart-3/20' },
      'T3': { label: 'Scholarly', className: 'bg-muted/10 text-muted-foreground border-muted/20' },
      'T4': { label: 'General', className: 'bg-muted/10 text-muted-foreground border-muted/20' }
    };
    
    if (!tier || !tierConfig[tier]) return null;
    const config = tierConfig[tier];
    
    return (
      <Badge className={`text-xs px-2 py-0.5 ${config.className} border`}>
        {config.label}
      </Badge>
    );
  };

  const stanceConfig = getStanceConfig(stance);
  const StanceIcon = stanceConfig.icon;
  
  return (
    <Card className="shadow-md hover:shadow-lg transition-shadow duration-200 border-border/50">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <Building2 className="w-4 h-4 text-muted-foreground" />
              <span className="font-semibold text-sm">
                {citation.snapshot?.publisher || 'Unknown Source'}
              </span>
              {citation.snapshot?.sourceTier && getTierBadge(citation.snapshot.sourceTier)}
            </div>
            
            {citation.snapshot?.publishedAt && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Calendar className="w-3 h-3" />
                <span>
                  {t('publishedOn', language)}: {new Date(citation.snapshot.publishedAt).toLocaleDateString(
                    language === 'id' ? 'id-ID' : 'en-US'
                  )}
                </span>
              </div>
            )}
          </div>
          
          {stance && (
            <Badge className={`px-2 py-1 ${stanceConfig.className} border`}>
              <StanceIcon className="w-3 h-3 mr-1" />
              {stanceConfig.label}
            </Badge>
          )}
        </div>
      </CardHeader>
      
      <CardContent className="space-y-3">
        <blockquote className="border-l-4 border-primary/30 pl-4 py-2 bg-surface-variant/50 rounded-r">
          <p className="text-sm leading-relaxed italic">"{citation.quote}"</p>
        </blockquote>
        
        <Separator className="my-3" />
        
        <div className="flex flex-col sm:flex-row gap-2 text-xs">
          {citation.snapshot?.url && (
            <Button
              variant="outline"
              size="sm"
              className="flex-1 justify-start gap-2"
              onClick={() => window.open(citation.snapshot?.url, '_blank')}
              data-testid="button-view-source"
            >
              <ExternalLink className="w-3 h-3" />
              <span className="truncate">{new URL(citation.snapshot.url).hostname}</span>
            </Button>
          )}
          
          {citation.snapshot?.archivedUrl && (
            <Button
              variant="outline"
              size="sm"
              className="justify-start gap-2"
              onClick={() => window.open(citation.snapshot?.archivedUrl, '_blank')}
              data-testid="button-view-archive"
            >
              <Archive className="w-3 h-3" />
              {t('viewArchive', language)}
            </Button>
          )}
        </div>
        
        {citation.snapshot?.sha256Hash && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono bg-muted/10 px-2 py-1 rounded">
            <Hash className="w-3 h-3" />
            <span className="truncate">SHA-256: {citation.snapshot.sha256Hash.substring(0, 12)}...</span>
            <Button
              variant="ghost"
              size="sm"
              className="ml-auto px-2 h-6 text-xs"
              onClick={() => navigator.clipboard.writeText(citation.snapshot?.sha256Hash || '')}
              data-testid="button-copy-hash"
            >
              Copy
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}