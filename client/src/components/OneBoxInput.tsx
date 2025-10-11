import { useState, useCallback } from 'react';
import { Upload, Image, Link2, FileText, Loader2, X } from 'lucide-react';
import { useDropzone } from 'react-dropzone';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { useLanguage } from '@/contexts/LanguageContext';
import { t } from '@/lib/i18n';

interface OneBoxInputProps {
  onSubmit: (input: { type: 'url' | 'text' | 'image'; value: string; excludeSocial: boolean }) => void;
  isProcessing?: boolean;
}

export function OneBoxInput({ onSubmit, isProcessing = false }: OneBoxInputProps) {
  const { language } = useLanguage();
  const [inputValue, setInputValue] = useState('');
  const [excludeSocial, setExcludeSocial] = useState(true);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file && file.type.startsWith('image/')) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onload = () => {
        setImagePreview(reader.result as string);
        setInputValue('');
      };
      reader.readAsDataURL(file);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': [] },
    multiple: false,
    noClick: true,
    onDragEnter: () => setIsDragging(true),
    onDragLeave: () => setIsDragging(false),
    disabled: isProcessing
  });

  const detectInputType = (value: string): 'url' | 'text' => {
    const urlPattern = /^(https?:\/\/|www\.)[^\s]+$/i;
    return urlPattern.test(value.trim()) ? 'url' : 'text';
  };

  const handleSubmit = () => {
    if (imageFile && imagePreview) {
      onSubmit({ type: 'image', value: imagePreview, excludeSocial });
    } else if (inputValue.trim()) {
      const type = detectInputType(inputValue);
      onSubmit({ type, value: inputValue.trim(), excludeSocial });
    }
  };

  const clearImage = () => {
    setImageFile(null);
    setImagePreview(null);
  };

  const isUrlInput = inputValue && detectInputType(inputValue) === 'url';

  return (
    <Card className="w-full max-w-2xl mx-auto shadow-lg border-primary/10" {...getRootProps()}>
      <div className="p-8">
        <div className="space-y-4">
          {/* Main Input Area */}
          <div className="relative">
            {imagePreview ? (
              <div className="relative rounded-lg overflow-hidden bg-surface-variant p-4">
                <img 
                  src={imagePreview} 
                  alt="Upload preview" 
                  className="max-h-64 mx-auto rounded-md"
                />
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute top-2 right-2 bg-background/80 backdrop-blur-sm"
                  onClick={clearImage}
                  disabled={isProcessing}
                  data-testid="button-clear-image"
                >
                  <X className="w-4 h-4" />
                </Button>
                <p className="text-center mt-2 text-sm text-muted-foreground">
                  {imageFile?.name}
                </p>
              </div>
            ) : (
              <div className="relative">
                <Textarea
                  placeholder={t('inputPlaceholder', language)}
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  className={`min-h-[120px] resize-none text-base pr-10 transition-all ${
                    isDragging ? 'border-primary ring-2 ring-primary/20' : ''
                  }`}
                  disabled={isProcessing}
                  data-testid="input-claim"
                />
                {isUrlInput && (
                  <Link2 className="absolute top-3 right-3 w-5 h-5 text-primary" />
                )}
                {!isUrlInput && inputValue && (
                  <FileText className="absolute top-3 right-3 w-5 h-5 text-muted-foreground" />
                )}
              </div>
            )}
          </div>

          {/* Drag & Drop Hint */}
          {isDragging && (
            <div className="absolute inset-0 bg-primary/5 backdrop-blur-sm rounded-lg flex items-center justify-center z-10 pointer-events-none">
              <div className="text-center">
                <Upload className="w-12 h-12 text-primary mx-auto mb-2" />
                <p className="text-primary font-medium">{t('dragDropHint', language)}</p>
              </div>
            </div>
          )}

          {/* File Upload Button */}
          {!imagePreview && (
            <div className="flex items-center gap-4">
              <input {...getInputProps()} />
              <Button
                variant="outline"
                size="sm"
                onClick={() => document.querySelector<HTMLInputElement>('input[type="file"]')?.click()}
                disabled={isProcessing}
                className="gap-2"
                data-testid="button-upload-image"
              >
                <Image className="w-4 h-4" />
                {t('uploadImage', language)}
              </Button>
              
              <div className="flex-1" />
              
              {/* Exclude Social Media Checkbox */}
              <div className="flex items-center gap-2">
                <Checkbox
                  id="exclude-social"
                  checked={excludeSocial}
                  onCheckedChange={(checked) => setExcludeSocial(checked as boolean)}
                  disabled={isProcessing}
                  data-testid="checkbox-exclude-social"
                />
                <Label 
                  htmlFor="exclude-social" 
                  className="text-sm text-muted-foreground cursor-pointer"
                >
                  {t('excludeSocial', language)}
                </Label>
              </div>
            </div>
          )}

          {/* Submit Button */}
          <div className="flex gap-3">
            <Button
              onClick={handleSubmit}
              disabled={isProcessing || (!inputValue.trim() && !imagePreview)}
              size="lg"
              className="flex-1 font-semibold"
              data-testid="button-check-fact"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  {t('processing', language)}
                </>
              ) : (
                t('checkFact', language)
              )}
            </Button>
            
            <Button
              variant="ghost"
              size="lg"
              disabled={isProcessing}
              data-testid="button-view-examples"
            >
              {t('viewExamples', language)}
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}