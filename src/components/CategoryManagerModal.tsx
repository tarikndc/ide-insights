import React, { useState } from 'react';
import { X, Plus, Edit, Trash2, Check, AlertCircle, FolderOpen, Loader2 } from 'lucide-react';

interface CategoryManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: string[];
  onCreateCategory: (name: string) => Promise<void>;
  onUpdateCategory: (oldName: string, newName: string) => Promise<void>;
  onDeleteCategory: (name: string) => Promise<void>;
}

export default function CategoryManagerModal({
  isOpen,
  onClose,
  categories,
  onCreateCategory,
  onUpdateCategory,
  onDeleteCategory
}: CategoryManagerModalProps) {
  const [newCat, setNewCat] = useState('');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingValue, setEditingValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = newCat.trim();
    if (!val) return;
    setError(null);
    setLoading(true);
    try {
      if (categories.some(c => c.toLowerCase() === val.toLowerCase())) {
        throw new Error('This category already exists.');
      }
      await onCreateCategory(val);
      setNewCat('');
    } catch (err: any) {
      setError(err.message || 'Failed to create category.');
    } finally {
      setLoading(false);
    }
  };

  const handleStartEdit = (index: number, value: string) => {
    setEditingIndex(index);
    setEditingValue(value);
    setError(null);
  };

  const handleSaveEdit = async (oldValue: string) => {
    const val = editingValue.trim();
    if (!val || val === oldValue) {
      setEditingIndex(null);
      return;
    }
    setError(null);
    setLoading(true);
    try {
      if (categories.some(c => c.toLowerCase() === val.toLowerCase() && c !== oldValue)) {
        throw new Error('Another category has this name already.');
      }
      await onUpdateCategory(oldValue, val);
      setEditingIndex(null);
    } catch (err: any) {
      setError(err.message || 'Failed to update category.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (catName: string) => {
    if (catName === 'Unassigned') {
      setError('Cannot delete default fallback category.');
      return;
    }
    if (!window.confirm(`Are you absolutely sure you want to delete category "${catName}"? This will reassign all items belonging to this category to "Unassigned". This action is irreversible.`)) {
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await onDeleteCategory(catName);
    } catch (err: any) {
      setError(err.message || 'Failed to delete category.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in font-sans-brand text-xs">
      <div className="bg-white rounded border border-gray-250 shadow-2xl max-w-md w-full overflow-hidden flex flex-col max-h-[85vh] select-none">
        {/* Header */}
        <div className="px-4 py-3 bg-[#004851] text-white flex justify-between items-center shrink-0">
          <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider font-mono">
            <FolderOpen className="w-4 h-4 text-[#f37021]" />
            Manage Categories
          </div>
          <button 
            onClick={onClose} 
            className="text-gray-200 hover:text-white font-bold p-1 hover:bg-white/15 rounded transition-all cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Error Ticker */}
        {error && (
          <div className="bg-rose-50 border-b border-rose-100 px-4 py-2 text-rose-800 font-semibold flex items-center gap-1.5 shrink-0">
            <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Content */}
        <div className="p-4 overflow-y-auto space-y-4 flex-1">
          {/* Create category input */}
          <form onSubmit={handleCreate} className="flex gap-2">
            <input
              type="text"
              value={newCat}
              onChange={(e) => setNewCat(e.target.value)}
              placeholder="Enter new category name..."
              className="flex-1 px-2.5 py-1.5 border border-gray-250 rounded bg-gray-50 focus:bg-white text-xs text-gray-800 outline-none focus:ring-1 focus:ring-[#004851]/50 focus:border-[#004851] transition-all"
              disabled={loading}
              id="new_cat_input"
            />
            <button
              type="submit"
              disabled={loading || !newCat.trim()}
              className="px-3 bg-[#004851] hover:bg-[#003c44] text-white font-bold rounded flex items-center gap-1 uppercase tracking-wider disabled:opacity-50 cursor-pointer transition-all shrink-0 h-8"
            >
              {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Plus className="w-3 h-3" />}
              Add
            </button>
          </form>

          {/* Categories List */}
          <div className="space-y-1.5">
            <h4 className="text-[10px] text-gray-400 font-bold uppercase font-mono tracking-wider">
              Existing Catalog Categories ({categories.length})
            </h4>
            
            <div className="border border-gray-200 rounded divide-y divide-gray-100 max-h-[45vh] overflow-y-auto bg-gray-50/50">
              {categories.map((cat, idx) => {
                const isEditing = editingIndex === idx;
                return (
                  <div key={cat} className="px-3 py-2 flex items-center justify-between hover:bg-gray-50 transition-colors">
                    {isEditing ? (
                      <div className="flex-1 flex gap-2 items-center mr-2">
                        <input
                          type="text"
                          value={editingValue}
                          onChange={(e) => setEditingValue(e.target.value)}
                          className="flex-1 px-2 py-0.5 border border-gray-300 rounded bg-white text-xs outline-none"
                          disabled={loading}
                          autoFocus
                          id={`cat_edit_input_${idx}`}
                        />
                        <button
                          onClick={() => handleSaveEdit(cat)}
                          disabled={loading || !editingValue.trim()}
                          className="p-1 text-emerald-605 hover:bg-emerald-50 rounded cursor-pointer"
                          title="Save Changes"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setEditingIndex(null)}
                          disabled={loading}
                          className="p-1 text-gray-400 hover:bg-gray-150 rounded cursor-pointer"
                          title="Cancel"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <span className="font-semibold text-gray-700">{cat}</span>
                        {cat !== 'Unassigned' && (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              onClick={() => handleStartEdit(idx, cat)}
                              disabled={loading}
                              className="p-1.5 text-[#004851] hover:bg-[#004851]/10 rounded cursor-pointer transition-colors"
                              title="Edit Name"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDelete(cat)}
                              disabled={loading}
                              className="p-1.5 text-rose-650 hover:bg-rose-50 rounded cursor-pointer transition-colors"
                              title="Delete Category"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                        {cat === 'Unassigned' && (
                          <span className="text-[9px] text-gray-400 font-mono italic px-2 py-0.5 bg-gray-200/60 rounded">Default</span>
                        )}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-2 bg-gray-50 border-t border-gray-200 text-right shrink-0">
          <button
            onClick={onClose}
            className="px-3 py-1 bg-white border border-gray-300 hover:bg-gray-100 text-gray-700 font-bold rounded uppercase tracking-wider transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
