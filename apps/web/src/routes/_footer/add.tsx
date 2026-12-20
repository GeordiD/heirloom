import { AddRecipeFromFileModal } from '#/components/recipe/AddRecipeFromFileModal';
import { AddRecipeFromPhotoModal } from '#/components/recipe/AddRecipeFromPhotoModal';
import { AddRecipeManuallyModal } from '#/components/recipe/AddRecipeManuallyModal';
import { Page } from '#/components/Page';
import { getApiClient } from '#/server/api-client';
import { getApiErrorMessage } from '#/utils/response';
import { Button, Card, TextInput } from '@mantine/core';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { parseResponse } from 'hono/client';
import { Camera, FileText, PenLine } from 'lucide-react';
import { useState } from 'react';

export const Route = createFileRoute('/_footer/add')({
  component: AddRecipePage,
});

function AddRecipePage() {
  const navigate = useNavigate();
  const [url, setUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [manualOpen, setManualOpen] = useState(false);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [fileOpen, setFileOpen] = useState(false);

  const isValidUrl = (() => {
    if (!url) return false;
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  })();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidUrl || isLoading) return;

    setIsLoading(true);
    setError('');
    try {
      const result = await parseResponse(
        getApiClient().api.v1['recipe-imports'].url.$post({ json: { url } }),
      );
      await navigate({ to: '/recipes/$id', params: { id: String(result.id) } });
    } catch (err) {
      console.error('Error adding recipe:', err);
      const message = getApiErrorMessage(err, 'Please check the URL and try again.');
      setError(`Failed to add recipe. ${message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const alternatives = [
    { label: 'Manually', testId: 'add-manual', icon: PenLine, open: () => setManualOpen(true) },
    { label: 'Photo', testId: 'add-photo', icon: Camera, open: () => setPhotoOpen(true) },
    { label: 'File', testId: 'add-file', icon: FileText, open: () => setFileOpen(true) },
  ];

  return (
    <Page title="Add Recipe">
      <Card withBorder>
        <form className="space-y-4" onSubmit={(e) => void handleSubmit(e)}>
          <TextInput
            label="Recipe URL"
            data-testid="add-url-input"
            type="url"
            value={url}
            placeholder="https://example.com/recipe"
            disabled={isLoading}
            description={
              url && !isValidUrl
                ? undefined
                : "Paste a link from any recipe website and we'll import it."
            }
            error={url && !isValidUrl ? 'Please enter a valid URL' : undefined}
            onChange={(e) => {
              setUrl(e.target.value);
              setError('');
            }}
          />
          <Button
            type="submit"
            fullWidth
            disabled={!isValidUrl || isLoading}
            data-testid="add-url-submit"
          >
            {isLoading ? 'Adding Recipe…' : 'Add Recipe'}
          </Button>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </form>
      </Card>

      <p className="mt-6 mb-3 text-sm text-muted-foreground">Or add it another way</p>
      <div className="grid grid-cols-3 gap-3">
        {alternatives.map(({ label, testId, icon: Icon, open }) => (
          <Button
            key={label}
            variant="default"
            className="h-auto py-4"
            data-testid={testId}
            onClick={open}
          >
            <span className="flex flex-col items-center gap-1">
              <Icon className="size-5" />
              {label}
            </span>
          </Button>
        ))}
      </div>

      <AddRecipeManuallyModal open={manualOpen} onClose={() => setManualOpen(false)} />
      <AddRecipeFromPhotoModal open={photoOpen} onClose={() => setPhotoOpen(false)} />
      <AddRecipeFromFileModal open={fileOpen} onClose={() => setFileOpen(false)} />
    </Page>
  );
}
