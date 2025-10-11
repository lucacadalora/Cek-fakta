import { TrendingUp, TrendingDown, BarChart3, Clock, Database, Zap } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useLanguage } from '@/contexts/LanguageContext';
import { t } from '@/lib/i18n';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';

interface AnalyticsData {
  hoaxPatterns: Array<{ category: string; count: number; trend: 'up' | 'down' | 'stable' }>;
  labelDistribution: Array<{ label: string; value: number }>;
  cacheHitRate: number;
  avgResponseTime: number;
  totalChecks: number;
  weeklyChecks: Array<{ day: string; count: number }>;
}

interface AnalyticsDashboardProps {
  data: AnalyticsData;
}

export function AnalyticsDashboard({ data }: AnalyticsDashboardProps) {
  const { language } = useLanguage();
  
  const COLORS = {
    True: 'hsl(var(--chart-2))',
    Misleading: 'hsl(var(--chart-3))',
    Hoax: 'hsl(var(--chart-4))',
    Disinformation: 'hsl(var(--destructive))',
    Unverified: 'hsl(var(--muted-foreground))'
  };

  const stats = [
    {
      title: t('cacheHitRate', language),
      value: `${Math.round(data.cacheHitRate * 100)}%`,
      icon: Database,
      change: data.cacheHitRate > 0.6 ? 'up' : 'down',
      changeValue: `${Math.round((data.cacheHitRate - 0.6) * 100)}%`,
      color: data.cacheHitRate > 0.6 ? 'text-chart-2' : 'text-chart-4'
    },
    {
      title: t('avgResponseTime', language),
      value: `${data.avgResponseTime}ms`,
      icon: Zap,
      change: data.avgResponseTime < 500 ? 'up' : 'down',
      changeValue: data.avgResponseTime < 500 ? 'Fast' : 'Slow',
      color: data.avgResponseTime < 500 ? 'text-chart-2' : 'text-chart-3'
    },
    {
      title: 'Total Checks',
      value: data.totalChecks.toLocaleString(),
      icon: BarChart3,
      change: 'up',
      changeValue: '+12%',
      color: 'text-primary'
    }
  ];

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.title} className="shadow-md">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{stat.title}</p>
                    <p className={`text-2xl font-bold mt-1 ${stat.color}`}>{stat.value}</p>
                    <div className="flex items-center gap-1 mt-2">
                      {stat.change === 'up' ? (
                        <TrendingUp className="w-4 h-4 text-chart-2" />
                      ) : (
                        <TrendingDown className="w-4 h-4 text-chart-4" />
                      )}
                      <span className={`text-xs ${stat.change === 'up' ? 'text-chart-2' : 'text-chart-4'}`}>
                        {stat.changeValue}
                      </span>
                    </div>
                  </div>
                  <div className="p-3 bg-primary/10 rounded-lg">
                    <Icon className="w-5 h-5 text-primary" />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Label Distribution Pie Chart */}
        <Card className="shadow-md">
          <CardHeader>
            <CardTitle className="text-lg">{t('verificationStats', language)}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.labelDistribution}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={(entry) => `${entry.label}: ${entry.value}`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {data.labelDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[entry.label as keyof typeof COLORS]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Weekly Checks Bar Chart */}
        <Card className="shadow-md">
          <CardHeader>
            <CardTitle className="text-lg">Weekly Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.weeklyChecks}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="day" className="text-xs" />
                  <YAxis className="text-xs" />
                  <Tooltip />
                  <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Hoax Patterns */}
      <Card className="shadow-md">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            {t('hoaxPatterns', language)}
            <Badge variant="secondary" className="ml-auto">
              {t('trendingClaims', language)}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {data.hoaxPatterns.map((pattern, index) => (
              <div key={pattern.category} className="flex items-center gap-4">
                <div className="w-8 text-center">
                  <Badge variant="outline" className="text-xs">
                    #{index + 1}
                  </Badge>
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium">{pattern.category}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground">{pattern.count} claims</span>
                      {pattern.trend === 'up' ? (
                        <TrendingUp className="w-4 h-4 text-chart-4" />
                      ) : pattern.trend === 'down' ? (
                        <TrendingDown className="w-4 h-4 text-chart-2" />
                      ) : (
                        <div className="w-4 h-4 rounded-full bg-muted" />
                      )}
                    </div>
                  </div>
                  <Progress 
                    value={(pattern.count / Math.max(...data.hoaxPatterns.map(p => p.count))) * 100} 
                    className="h-2"
                  />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}