import { Shield, Share2, Archive, AlertTriangle, XCircle, CheckCircle, HelpCircle, AlertOctagon } from 'lucide-react';
import { Card, CardContent, CardHeader, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { useLanguage } from '@/contexts/LanguageContext';
import { t } from '@/lib/i18n';
import type { Verdict } from '@shared/schema';

interface VerdictCardProps {
  verdict: Verdict & {
    claim?: { rawInput: string };
  };
  onViewEvidence?: () => void;
  onShare?: () => void;
  onArchive?: () => void;
}

export function VerdictCard({ verdict, onViewEvidence, onShare, onArchive }: VerdictCardProps) {
  const { language } = useLanguage();

  const getLabelConfig = (label: string) => {
    switch (label) {
      case 'True':
        return {
          icon: CheckCircle,
          bgClass: 'bg-chart-2/10',
          textClass: 'text-chart-2',
          borderClass: 'border-chart-2/20',
          progressClass: 'bg-chart-2'
        };
      case 'Misleading':
        return {
          icon: AlertTriangle,
          bgClass: 'bg-chart-3/10',
          textClass: 'text-chart-3',
          borderClass: 'border-chart-3/20',
          progressClass: 'bg-chart-3'
        };
      case 'Hoax':
        return {
          icon: XCircle,
          bgClass: 'bg-chart-4/10',
          textClass: 'text-chart-4',
          borderClass: 'border-chart-4/20',
          progressClass: 'bg-chart-4'
        };
      case 'Disinformation':
        return {
          icon: AlertOctagon,
          bgClass: 'bg-destructive/10',
          textClass: 'text-destructive',
          borderClass: 'border-destructive/20',
          progressClass: 'bg-destructive'
        };
      default:
        return {
          icon: HelpCircle,
          bgClass: 'bg-muted/10',
          textClass: 'text-muted-foreground',
          borderClass: 'border-muted/20',
          progressClass: 'bg-muted-foreground'
        };
    }
  };

  const config = getLabelConfig(verdict.label);
  const Icon = config.icon;
  const fisScore = Math.round(verdict.fisScore);
  const getFISColor = (score: number) => {
    if (score >= 70) return 'text-chart-2';
    if (score >= 40) return 'text-chart-3';
    return 'text-chart-4';
  };

  const rationale = language === 'id' && verdict.rationaleId ? verdict.rationaleId : verdict.rationale;

  return (
    <Card className="w-full shadow-lg border-primary/10 overflow-hidden">
      <CardHeader className="pb-4">
        <div className="flex items-start justify-between gap-4">
          <Badge 
            className={`px-4 py-1.5 text-sm font-semibold ${config.bgClass} ${config.textClass} ${config.borderClass} border`}
            data-testid={`verdict-label-${verdict.label.toLowerCase()}`}
          >
            <Icon className="w-4 h-4 mr-2" />
            {t(`verdict${verdict.label}` as any, language)}
          </Badge>
          
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-xs text-muted-foreground">{t('factIntegrityScore', language)}</p>
              <div className="flex items-baseline gap-1">
                <span className={`text-2xl font-bold ${getFISColor(fisScore)}`}>{fisScore}</span>
                <span className="text-sm text-muted-foreground">/100</span>
              </div>
            </div>
            <div className="relative w-16 h-16">
              <svg className="transform -rotate-90 w-16 h-16">
                <circle
                  cx="32"
                  cy="32"
                  r="28"
                  stroke="currentColor"
                  strokeWidth="4"
                  fill="none"
                  className="text-muted/20"
                />
                <circle
                  cx="32"
                  cy="32"
                  r="28"
                  stroke="currentColor"
                  strokeWidth="4"
                  fill="none"
                  strokeDasharray={`${(fisScore / 100) * 176} 176`}
                  className={config.progressClass.replace('bg-', 'text-')}
                />
              </svg>
              <Shield className={`absolute inset-0 m-auto w-6 h-6 ${config.textClass}`} />
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {verdict.claim && (
          <>
            <div>
              <p className="text-sm font-semibold text-muted-foreground mb-1">Claim:</p>
              <p className="text-base leading-relaxed">{verdict.claim.rawInput}</p>
            </div>
            <Separator />
          </>
        )}
        
        <div>
          <p className="text-sm font-semibold text-muted-foreground mb-2">Verdict:</p>
          <p className="text-base leading-relaxed">{rationale}</p>
        </div>

        {/* Confidence Score */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">{t('confidence', language)}</span>
            <span className="font-medium">{Math.round(verdict.confidence * 100)}%</span>
          </div>
          <Progress value={verdict.confidence * 100} className="h-2" />
        </div>

        {/* FIS Component Scores */}
        {verdict.evidenceCoverage && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 pt-2">
            {[
              { label: 'Evidence', value: verdict.evidenceCoverage },
              { label: 'Stance', value: verdict.stanceConsistency },
              { label: 'Temporal', value: verdict.temporalFit },
              { label: 'Provenance', value: verdict.provenance },
              { label: 'Quality', value: verdict.sourceQuality }
            ].map((item) => (
              <div key={item.label} className="text-center">
                <p className="text-xs text-muted-foreground mb-1">{item.label}</p>
                <p className="text-sm font-semibold">{Math.round((item.value || 0) * 100)}</p>
              </div>
            ))}
          </div>
        )}

        {/* Metadata */}
        <div className="flex items-center justify-between text-sm text-muted-foreground pt-2">
          <span>{t('checkedOn', language)}: {new Date(verdict.decidedAt).toLocaleDateString(language === 'id' ? 'id-ID' : 'en-US')}</span>
          <span>•</span>
          <span>{t('sources', language)}: {verdict.evidenceCoverage ? Math.round(verdict.evidenceCoverage * 10) : 0}</span>
        </div>
      </CardContent>

      <CardFooter className="pt-4 gap-2">
        <Button 
          onClick={onViewEvidence} 
          className="flex-1"
          data-testid="button-view-evidence"
        >
          {t('viewEvidence', language)}
        </Button>
        <Button 
          variant="outline" 
          size="icon"
          onClick={onShare}
          data-testid="button-share"
        >
          <Share2 className="w-4 h-4" />
        </Button>
        <Button 
          variant="outline" 
          size="icon"
          onClick={onArchive}
          data-testid="button-archive"
        >
          <Archive className="w-4 h-4" />
        </Button>
      </CardFooter>
    </Card>
  );
}