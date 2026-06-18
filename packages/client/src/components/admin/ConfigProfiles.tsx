import { useState } from 'react';
import { AgentConfig, ElevenLabsVoice } from '../../types';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';
import { AgentConfigForm } from './AgentConfigForm';

interface ConfigProfilesProps {
  configs: AgentConfig[];
  voices: ElevenLabsVoice[];
  onActivate: (id: string) => Promise<void>;
  onUpdate: (id: string, data: Partial<AgentConfig>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onCreate: (data: Partial<AgentConfig>) => Promise<void>;
}

export function ConfigProfiles({ configs, voices, onActivate, onUpdate, onDelete, onCreate }: ConfigProfilesProps) {
  const [editing, setEditing] = useState<AgentConfig | null>(null);
  const [creating, setCreating] = useState(false);

  const blankConfig: AgentConfig = {
    _id: '',
    name: 'New Agent',
    systemPrompt: 'You are a helpful voice support agent.',
    voiceId: '21m00Tcm4TlvDq8ikWAM',
    language: 'en',
    maxTokens: 150,
    temperature: 0.7,
    isActive: false,
  };

  if (creating) {
    return (
      <div className="p-4">
        <div className="flex items-center gap-2 mb-4">
          <button onClick={() => setCreating(false)} className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 text-sm">← Back</button>
          <h3 className="font-medium text-gray-900 dark:text-gray-100">Create New Profile</h3>
        </div>
        <AgentConfigForm
          config={blankConfig}
          voices={voices}
          onSave={async (data) => { await onCreate(data); setCreating(false); }}
        />
      </div>
    );
  }

  if (editing) {
    return (
      <div className="p-4">
        <div className="flex items-center gap-2 mb-4">
          <button onClick={() => setEditing(null)} className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 text-sm">← Back</button>
          <h3 className="font-medium text-gray-900 dark:text-gray-100">Edit: {editing.name}</h3>
        </div>
        <AgentConfigForm
          config={editing}
          voices={voices}
          onSave={async (data) => { await onUpdate(editing._id, data); setEditing(null); }}
        />
      </div>
    );
  }

  return (
    <div className="p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-medium text-gray-900 dark:text-gray-100">Agent Profiles</h3>
        <Button size="sm" onClick={() => setCreating(true)}>+ New Profile</Button>
      </div>

      {configs.map(cfg => (
        <div key={cfg._id} className="border border-gray-200 dark:border-gray-700 rounded-xl p-4 flex items-start justify-between gap-3 bg-white dark:bg-gray-800">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-medium text-sm text-gray-900 dark:text-gray-100">{cfg.name}</span>
              {cfg.isActive && <Badge variant="success">Active</Badge>}
              <span className="text-xs text-gray-400 dark:text-gray-500">{cfg.language.toUpperCase()}</span>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 truncate">{cfg.systemPrompt}</p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {!cfg.isActive && (
              <Button size="sm" variant="secondary" onClick={() => onActivate(cfg._id)}>Set Active</Button>
            )}
            <Button size="sm" variant="ghost" onClick={() => setEditing(cfg)}>Edit</Button>
            {!cfg.isActive && configs.length > 1 && (
              <Button size="sm" variant="danger" onClick={() => onDelete(cfg._id)}>Delete</Button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
