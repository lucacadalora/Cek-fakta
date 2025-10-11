import { useQuery } from '@tanstack/react-query';
import { AnalyticsDashboard } from '@/components/AnalyticsDashboard';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent } from '@/components/ui/card';
import { useLanguage } from '@/contexts/LanguageContext';
import { t } from '@/lib/i18n';

export default function Analytics() {
  const { language } = useLanguage();

  const { data: analyticsData, isLoading } = useQuery({
    queryKey: ['/api/analytics'],
    staleTime: 60000 // Cache for 1 minute
  });

  // Mock data for demonstration - will be replaced with real data from API
  const mockData = {
    hoaxPatterns: [
      { category: 'Political', count: 156, trend: 'up' as const },
      { category: 'Health', count: 98, trend: 'down' as const },
      { category: 'Economic', count: 87, trend: 'stable' as const },
      { category: 'Celebrity', count: 65, trend: 'up' as const },
      { category: 'Technology', count: 43, trend: 'down' as const }
    ],
    labelDistribution: [
      { label: 'True', value: 234 },
      { label: 'Misleading', value: 156 },
      { label: 'Hoax', value: 89 },
      { label: 'Disinformation', value: 45 },
      { label: 'Unverified', value: 67 }
    ],
    cacheHitRate: 0.72,
    avgResponseTime: 342,
    totalChecks: 1567,
    weeklyChecks: [
      { day: 'Mon', count: 234 },
      { day: 'Tue', count: 189 },
      { day: 'Wed', count: 256 },
      { day: 'Thu', count: 198 },
      { day: 'Fri', count: 267 },
      { day: 'Sat', count: 145 },
      { day: 'Sun', count: 178 }
    ]
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground">{t('analytics', language)}</h1>
          <p className="text-muted-foreground mt-2">
            {language === 'id' 
              ? 'Pantau tren hoaks dan performa sistem' 
              : 'Monitor hoax trends and system performance'}
          </p>
        </div>

        {isLoading ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <Card key={i}>
                  <CardContent className="p-6">
                    <Skeleton className="h-8 w-24 mb-2" />
                    <Skeleton className="h-4 w-32" />
                  </CardContent>
                </Card>
              ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {[1, 2].map((i) => (
                <Card key={i}>
                  <CardContent className="p-6">
                    <Skeleton className="h-64 w-full" />
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        ) : (
          <AnalyticsDashboard data={analyticsData || mockData} />
        )}
      </div>
    </div>
  );
}