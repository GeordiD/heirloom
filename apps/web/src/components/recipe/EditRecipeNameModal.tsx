import { getApiClient } from '#/server/api-client';
import { ModalFooter } from '#/components/ui/ModalFooter';
import { Button, Modal, TextInput } from '@mantine/core';
import { useRouter } from '@tanstack/react-router';
import { parseResponse } from 'hono/client';
import { useState } from 'react';

interface Props {
  recipeId: number;
  currentName: string;
  open: boolean;
  onClose: () => void;
}

export function EditRecipeNameModal({ recipeId, currentName, open, onClose }: Props) {
  const router = useRouter();
  const [name, setName] = useState(currentName);
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    const trimmed = name.trim();
    if (!trimmed || trimmed === currentName) {
      onClose();
      return;
    }

    setIsSaving(true);
    try {
      await parseResponse(
        getApiClient().api.v1.recipes[':id'].$patch({
          param: { id: String(recipeId) },
          json: { name: trimmed },
        }),
      );
      await router.invalidate();
      onClose();
    } catch (err) {
      console.error('Failed to update recipe name:', err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal opened={open} onClose={onClose} title="Edit Recipe Name">
      <TextInput
        label="Recipe name"
        data-testid="recipe-name-input"
        value={name}
        disabled={isSaving}
        data-autofocus
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') void handleSave();
        }}
      />

      <ModalFooter>
        <Button variant="subtle" color="gray" disabled={isSaving} onClick={onClose}>
          Cancel
        </Button>
        <Button
          disabled={isSaving}
          data-testid="recipe-name-save"
          onClick={() => void handleSave()}
        >
          {isSaving ? 'Saving…' : 'Save'}
        </Button>
      </ModalFooter>
    </Modal>
  );
}
