import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/button';

export function LanguageToggle() {
  const { language, setLanguage } = useLanguage();

  return (
    <div className="flex items-center gap-1 p-1 bg-surface-variant rounded-full">
      <Button
        variant={language === 'id' ? 'primary' : 'ghost'}
        size="sm"
        onClick={() => setLanguage('id')}
        className="rounded-full px-3 py-1 text-xs font-medium transition-all duration-200"
        data-testid="button-language-id"
      >
        <span className="mr-1.5">🇮🇩</span>
        ID
      </Button>
      <Button
        variant={language === 'en' ? 'primary' : 'ghost'}
        size="sm"
        onClick={() => setLanguage('en')}
        className="rounded-full px-3 py-1 text-xs font-medium transition-all duration-200"
        data-testid="button-language-en"
      >
        <span className="mr-1.5">🇬🇧</span>
        EN
      </Button>
    </div>
  );
}