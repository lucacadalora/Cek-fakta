import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { OneBoxInput } from '@/components/OneBoxInput';
import { ProcessingStatus } from '@/components/ProcessingStatus';
import { VerdictCard } from '@/components/VerdictCard';
import { EvidenceCard } from '@/components/EvidenceCard';
import { HistoricalMatch } from '@/components/HistoricalMatch';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { useLanguage } from '@/contexts/LanguageContext';
import { t } from '@/lib/i18n';
import { apiRequest, queryClient } from '@/lib/queryClient';
import type { Verdict, Citation, ClaimMatch } from '@shared/schema';
import { AlertCircle } from 'lucide-react';

interface ClaimSubmission {
  type: 'url' | 'text' | 'image';
  value: string;
  excludeSocial: boolean;
}

interface ProcessingResponse {
  claimId: string;
  status: string;
}

interface FactCheckResult {
  verdict: Verdict & { claim?: any };
  citations: (Citation & { snapshot?: any })[];
  historicalMatches?: ClaimMatch[];
}

export default function Home() {
  const { language } = useLanguage();
  const [claimId, setClaimId] = useState<string | null>(null);
  const [showEvidence, setShowEvidence] = useState(false);

  // Submit claim mutation
  const submitClaim = useMutation<ProcessingResponse, Error, ClaimSubmission>({
    mutationFn: async (submission: ClaimSubmission) => {
      const response = await apiRequest<ProcessingResponse>('POST', '/api/ingest', {
        inputType: submission.type,
        rawInput: submission.value,
        excludeSocial: submission.excludeSocial
      });
      return response;
    },
    onSuccess: (data) => {
      setClaimId(data.claimId);
      setShowEvidence(false);
    }
  });

  // Poll for processing status
  const { data: processingStatus } = useQuery<ProcessingResponse>({
    queryKey: ['/api/claims', claimId, 'status'],
    enabled: !!claimId && !submitClaim.isError,
    refetchInterval: (query) => {
      const status = (query.state.data as ProcessingResponse | undefined)?.status;
      return status === 'complete' || status === 'failed' ? false : 2000;
    }
  });

  // Fetch final result when processing is complete
  const { data: factCheckResult, isLoading: isLoadingResult } = useQuery<FactCheckResult>({
    queryKey: ['/api/claims', claimId, 'result'],
    enabled: processingStatus?.status === 'complete'
  });

  // Map processing status to steps
  const getProcessingSteps = (): Array<{
    key: 'analyzing' | 'searching' | 'verifying' | 'complete';
    status: 'pending' | 'active' | 'complete';
  }> => {
    const statusMap: Record<string, number> = {
      'pending': 0,
      'analyzing': 1,
      'searching': 2,
      'verifying': 3,
      'complete': 4
    };

    const currentStep = statusMap[processingStatus?.status || 'pending'] || 0;

    return [
      { key: 'analyzing', status: (currentStep > 1 ? 'complete' : currentStep === 1 ? 'active' : 'pending') as 'pending' | 'active' | 'complete' },
      { key: 'searching', status: (currentStep > 2 ? 'complete' : currentStep === 2 ? 'active' : 'pending') as 'pending' | 'active' | 'complete' },
      { key: 'verifying', status: (currentStep > 3 ? 'complete' : currentStep === 3 ? 'active' : 'pending') as 'pending' | 'active' | 'complete' },
      { key: 'complete', status: (currentStep === 4 ? 'complete' : 'pending') as 'pending' | 'active' | 'complete' }
    ];
  };

  const hasHistoricalMatch = factCheckResult?.historicalMatches && factCheckResult.historicalMatches.length > 0;

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-foreground tracking-tight mb-4">
            {t('title', language)}
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            {t('tagline', language)}
          </p>
        </div>

        {/* Input Section */}
        {!claimId && (
          <div className="mb-12">
            <OneBoxInput 
              onSubmit={(submission) => submitClaim.mutate(submission)}
              isProcessing={submitClaim.isPending}
            />
            
            {submitClaim.isError && (
              <Alert className="mt-4 max-w-2xl mx-auto" variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  {t('errorOccurred', language)}. {t('tryAgain', language)}.
                </AlertDescription>
              </Alert>
            )}
          </div>
        )}

        {/* Processing Status */}
        {claimId && processingStatus?.status !== 'complete' && (
          <div className="mb-12">
            <ProcessingStatus steps={getProcessingSteps()} />
          </div>
        )}

        {/* Results Section */}
        {processingStatus?.status === 'complete' && (
          <div className="space-y-6">
            {/* Historical Match Alert */}
            {hasHistoricalMatch && (
              <HistoricalMatch
                matchCount={factCheckResult.historicalMatches!.length}
                lastVerified={new Date(factCheckResult.historicalMatches![0].createdAt)}
                averageFIS={factCheckResult.verdict.fisScore}
                onViewRelated={() => console.log('View related')}
              />
            )}

            {/* Verdict Card */}
            {isLoadingResult ? (
              <Card className="max-w-2xl mx-auto">
                <CardContent className="p-6">
                  <Skeleton className="h-8 w-32 mb-4" />
                  <Skeleton className="h-4 w-full mb-2" />
                  <Skeleton className="h-4 w-3/4" />
                </CardContent>
              </Card>
            ) : factCheckResult?.verdict ? (
              <div className="max-w-2xl mx-auto">
                <VerdictCard
                  verdict={factCheckResult.verdict}
                  onViewEvidence={() => setShowEvidence(!showEvidence)}
                  onShare={() => console.log('Share')}
                  onArchive={() => console.log('Archive')}
                />
              </div>
            ) : null}

            {/* Evidence Section */}
            {showEvidence && factCheckResult?.citations && (
              <div className="mt-8">
                <Card>
                  <CardHeader>
                    <CardTitle>{t('evidenceTitle', language)}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid gap-4 md:grid-cols-2">
                      {factCheckResult.citations.map((citation, index) => (
                        <EvidenceCard
                          key={citation.id || index}
                          citation={citation}
                          stance={citation.snapshot?.stance as any}
                        />
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Check Another Button */}
            {factCheckResult && (
              <div className="text-center mt-8">
                <button
                  onClick={() => {
                    setClaimId(null);
                    setShowEvidence(false);
                    queryClient.invalidateQueries();
                  }}
                  className="px-6 py-3 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors"
                  data-testid="button-check-another"
                >
                  {t('checkFact', language)} {language === 'id' ? 'Lainnya' : 'Another'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}