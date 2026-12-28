import { toast } from 'sonner';
import { useState, useCallback } from 'react';

import IconButton from '@mui/material/IconButton';

import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

export function LazyPdfDownloadButton({
  loadDocument,
  fileName,
  disabled = false,
  color = 'primary',
  ariaLabel = 'Download PDF',
  ...other
}) {
  const [isLoading, setIsLoading] = useState(false);

  const handleDownload = useCallback(async () => {
    if (isLoading || disabled) return;

    try {
      setIsLoading(true);
      const [{ pdf }, doc] = await Promise.all([
        import('@react-pdf/renderer'),
        loadDocument(),
      ]);
      const blob = await pdf(doc).toBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      console.error('Failed to generate PDF:', error);
      toast.error('Failed to generate PDF. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [disabled, fileName, isLoading, loadDocument]);

  return (
    <IconButton
      color={color}
      disabled={disabled || isLoading}
      onClick={handleDownload}
      aria-label={ariaLabel}
      {...other}
    >
      <Iconify icon={isLoading ? 'line-md:loading-loop' : 'fa:file-pdf-o'} />
    </IconButton>
  );
}
