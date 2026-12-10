import { AddRecipeFromFileModal } from '#/components/recipe/AddRecipeFromFileModal';
import { AddRecipeFromPhotoModal } from '#/components/recipe/AddRecipeFromPhotoModal';
import { AddRecipeManuallyModal } from '#/components/recipe/AddRecipeManuallyModal';
import { Page } from '#/components/Page';
import { Button } from '#/components/ui/button';
import { Card, CardContent } from '#/components/ui/card';
import { Input } from '#/components/ui/input';
import { Label } from '#/components/ui/label';
import { getApiClient } from '#/server/api-client';
import { getApiErrorMessage } from '#/utils/response';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { parseResponse } from 'hono/client';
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

  return (
    <Page title="Add Recipe">
      <div className="space-y-6">
        <Card>
          <CardContent>
            <form className="space-y-4" onSubmit={(e) => void handleSubmit(e)}>
              <div className="space-y-1">
                <Label htmlFor="recipe-url">Recipe URL</Label>
                <Input
                  id="recipe-url"
                  type="url"
                  value={url}
                  placeholder="https://example.com/recipe"
                  disabled={isLoading}
                  onChange={(e) => {
                    setUrl(e.target.value);
                    setError('');
                  }}
                />
                {url && !isValidUrl && (
                  <p className="text-sm text-destructive">Please enter a valid URL</p>
                )}
              </div>
              <Button type="submit" disabled={!isValidUrl || isLoading} className="w-full">
                {isLoading ? 'Adding Recipe…' : 'Add Recipe'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {error && (
          <div className="rounded-md border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        )}

        <div className="flex items-center gap-4">
          <div className="flex-1 border-t" />
          <span className="text-sm text-muted-foreground">or</span>
          <div className="flex-1 border-t" />
        </div>

        <Button variant="outline" className="w-full" onClick={() => setManualOpen(true)}>
          Add Manually
        </Button>

        <Button variant="outline" className="w-full" onClick={() => setPhotoOpen(true)}>
          Add via Photo
        </Button>

        <Button variant="outline" className="w-full" onClick={() => setFileOpen(true)}>
          Add via File
        </Button>

        <Card className="bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800">
          <CardContent>
            <div className="text-sm text-blue-800 dark:text-blue-200">
              <h3 className="font-medium mb-2">How to add a recipe:</h3>
              <ol className="list-decimal list-inside space-y-1">
                <li>Copy the URL of a recipe from any cooking website</li>
                <li>Paste it into the URL field above</li>
                <li>Click "Add Recipe" to fetch and save it to your collection</li>
              </ol>
            </div>
          </CardContent>
        </Card>
      </div>

      <AddRecipeManuallyModal open={manualOpen} onClose={() => setManualOpen(false)} />
      <AddRecipeFromPhotoModal open={photoOpen} onClose={() => setPhotoOpen(false)} />
      <AddRecipeFromFileModal open={fileOpen} onClose={() => setFileOpen(false)} />
    </Page>
  );
}
