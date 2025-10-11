import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useLanguage } from '@/contexts/LanguageContext';
import { t } from '@/lib/i18n';
import { Clock, ExternalLink, Search } from 'lucide-react';
import { Link } from 'wouter';
import type { Claim, Verdict } from '@shared/schema';

interface HistoricalClaim extends Claim {
  verdict?: Verdict;
}

export default function History() {
  const { language } = useLanguage();

  const { data: claims, isLoading } = useQuery<HistoricalClaim[]>({
    queryKey: ['/api/claims/history']
  });

  const getLabelColor = (label?: string) => {
    switch (label) {
      case 'True': return 'bg-chart-2/10 text-chart-2 border-chart-2/20';
      case 'Misleading': return 'bg-chart-3/10 text-chart-3 border-chart-3/20';
      case 'Hoax': return 'bg-chart-4/10 text-chart-4 border-chart-4/20';
      case 'Disinformation': return 'bg-destructive/10 text-destructive border-destructive/20';
      default: return 'bg-muted/10 text-muted-foreground border-muted/20';
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground">{t('history', language)}</h1>
          <p className="text-muted-foreground mt-2">
            {language === 'id' ? 'Riwayat pemeriksaan fakta Anda' : 'Your fact-checking history'}
          </p>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <Card key={i}>
                <CardContent className="p-6">
                  <Skeleton className="h-4 w-3/4 mb-2" />
                  <Skeleton className="h-3 w-1/2" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : claims && claims.length > 0 ? (
          <div className="space-y-4">
            {claims.map((claim) => (
              <Card key={claim.id} className="hover:shadow-lg transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 space-y-2">
                      <p className="text-sm font-medium line-clamp-2">
                        {claim.normalizedText || claim.rawInput}
                      </p>
                      
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {new Date(claim.createdAt).toLocaleDateString(language === 'id' ? 'id-ID' : 'en-US')}
                        </div>
                        
                        <Badge variant="outline" className="text-xs">
                          {claim.inputType.toUpperCase()}
                        </Badge>
                        
                        {claim.searchCount > 1 && (
                          <Badge variant="secondary" className="text-xs">
                            {claim.searchCount}x checked
                          </Badge>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      {claim.verdict && (
                        <Badge className={`${getLabelColor(claim.verdict.label)} border`}>
                          {t(`verdict${claim.verdict.label}` as any, language)}
                        </Badge>
                      )}
                      
                      <Link href={`/claim/${claim.id}`}>
                        <Button variant="ghost" size="icon">
                          <ExternalLink className="w-4 h-4" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="p-12 text-center">
              <Search className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">
                {language === 'id' ? 'Belum ada riwayat pemeriksaan' : 'No fact-check history yet'}
              </p>
              <Link href="/">
                <Button className="mt-4">
                  {t('checkFact', language)}
                </Button>
              </Link>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}