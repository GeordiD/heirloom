import { ModalFooter } from '#/components/ui/ModalFooter';
import { Button, Modal, TextInput } from '@mantine/core';
import { useState } from 'react';

interface Props {
  open: boolean;
  onClose: () => void;
  onAdd: (ingredientText: string) => Promise<void>;
}

export function AddShoppingListItemModal({ open, onClose, onAdd }: Props) {
  const [ingredientText, setIngredientText] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleClose = () => {
    setIngredientText('');
    onClose();
  };

  const handleAdd = async () => {
    const trimmed = ingredientText.trim();
    if (!trimmed) return;

    setIsSaving(true);
    try {
      await onAdd(trimmed);
      setIngredientText('');
      onClose();
    } catch (err) {
      console.error('Failed to add shopping list item:', err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal opened={open} onClose={handleClose} title="Add Item">
      <TextInput
        label="Item"
        data-testid="shopping-add-input"
        value={ingredientText}
        disabled={isSaving}
        data-autofocus
        placeholder="e.g. Paper towels"
        onChange={(e) => setIngredientText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') void handleAdd();
        }}
      />

      <ModalFooter>
        <Button variant="subtle" color="gray" disabled={isSaving} onClick={handleClose}>
          Cancel
        </Button>
        <Button
          disabled={isSaving || !ingredientText.trim()}
          data-testid="shopping-add-save"
          onClick={() => void handleAdd()}
        >
          {isSaving ? 'Adding…' : 'Add'}
        </Button>
      </ModalFooter>
    </Modal>
  );
}
