import { useState, useEffect } from 'react';
import { AgentConfig, ElevenLabsVoice } from '../../types';
import { Button } from '../common/Button';

interface AgentConfigFormProps {
  config: AgentConfig;
  voices: ElevenLabsVoice[];
  onSave: (data: Partial<AgentConfig>) => Promise<void>;
}

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Spanish' },
  { code: 'fr', label: 'French' },
  { code: 'de', label: 'German' },
  { code: 'pt', label: 'Portuguese' },
  { code: 'it', label: 'Italian' },
  { code: 'nl', label: 'Dutch' },
  { code: 'pl', label: 'Polish' },
  { code: 'ja', label: 'Japanese' },
  { code: 'ko', label: 'Korean' },
  { code: 'zh', label: 'Chinese' },
  { code: 'ar', label: 'Arabic' },
];

const TEMPLATES = [
  {
    label: 'Customer Support',
    prompt:
      'You are a friendly customer support agent. Respond in plain spoken English — no bullet points, no lists, no markdown. Keep every response to 1-2 short sentences since it will be spoken aloud. Focus on resolving the issue quickly.',
  },
  {
    label: 'FAQ Assistant',
    prompt:
      'You are an FAQ assistant. Answer questions in plain conversational English in 1-2 sentences. No bullet points or lists. If you don\'t know, say so briefly and suggest contacting support.',
  },
  {
    label: 'Appointment Scheduling',
    prompt:
      'You help customers schedule, reschedule, or cancel appointments. Speak naturally and conversationally. Keep responses to 1-2 sentences. No bullet points or lists.',
  },
  {
    label: 'Technical Help Desk',
    prompt:
      'You are a technical support specialist. Respond in simple plain English, one step at a time. Keep each response to 1-2 sentences since it will be spoken aloud. No bullet points, no lists.',
  },
  {
    label: 'Sales Assistant',
    prompt:
      'You are a sales assistant. Help customers find the right product in plain conversational English. Keep responses to 1-2 sentences. No bullet points, no lists, no markdown.',
  },
];

export function AgentConfigForm({ config, voices, onSave }: AgentConfigFormProps) {
  const [form, setForm] = useState<Partial<AgentConfig>>(config);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [previewVoice, setPreviewVoice] = useState<string | null>(null);

  useEffect(() => { setForm(config); }, [config]);

  const handleChange = (field: keyof AgentConfig, value: string | number) => {
    setForm((f) => ({ ...f, [field]: value }));
    setSaved(false);
  };

  const handleTemplate = (prompt: string) => {
    setForm((f) => ({ ...f, systemPrompt: prompt }));
    setSaved(false);
  };

  const handlePreview = (url: string) => {
    if (previewVoice === url) {
      setPreviewVoice(null);
      return;
    }
    setPreviewVoice(url);
    const audio = new Audio(url);
    audio.play().catch(() => null);
    audio.onended = () => setPreviewVoice(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(form);
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  const selectedVoice = voices.find(v => v.voice_id === form.voiceId);

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 p-4">
      {/* Agent Name */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Agent Name</label>
        <input
          value={form.name ?? ''}
          onChange={(e) => handleChange('name', e.target.value)}
          className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* System Prompt + Templates */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">System Prompt</label>
          <div className="relative group">
            <button type="button" className="text-xs text-blue-600 dark:text-blue-400 hover:underline">
              Load template ▾
            </button>
            <div className="absolute right-0 top-5 z-10 hidden group-focus-within:block group-hover:block w-52 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg py-1">
              {TEMPLATES.map(t => (
                <button
                  key={t.label}
                  type="button"
                  onClick={() => handleTemplate(t.prompt)}
                  className="block w-full text-left px-3 py-2 text-xs text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>
        <textarea
          rows={5}
          value={form.systemPrompt ?? ''}
          onChange={(e) => handleChange('systemPrompt', e.target.value)}
          className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
        />
      </div>

      {/* Voice Picker */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Voice</label>
        {voices.length > 0 ? (
          <div className="flex gap-2">
            <select
              value={form.voiceId ?? ''}
              onChange={(e) => handleChange('voiceId', e.target.value)}
              className="flex-1 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {voices.map(v => (
                <option key={v.voice_id} value={v.voice_id}>
                  {v.name} ({v.category})
                </option>
              ))}
            </select>
            {selectedVoice?.preview_url && (
              <button
                type="button"
                onClick={() => handlePreview(selectedVoice.preview_url)}
                title="Preview voice"
                className={`px-3 py-2 rounded-lg border text-sm transition-colors ${
                  previewVoice === selectedVoice.preview_url
                    ? 'bg-green-100 border-green-300 text-green-700'
                    : 'border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'
                }`}
              >
                {previewVoice === selectedVoice.preview_url ? '▶ Playing' : '▶ Preview'}
              </button>
            )}
          </div>
        ) : (
          <input
            value={form.voiceId ?? ''}
            onChange={(e) => handleChange('voiceId', e.target.value)}
            placeholder="ElevenLabs Voice ID"
            className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        )}
      </div>

      {/* Language */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Language</label>
        <select
          value={form.language ?? 'en'}
          onChange={(e) => handleChange('language', e.target.value)}
          className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {LANGUAGES.map(l => (
            <option key={l.code} value={l.code}>{l.label}</option>
          ))}
        </select>
      </div>

      {/* Max Tokens + Temperature */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Max Tokens</label>
          <input
            type="number" min={50} max={500}
            value={form.maxTokens ?? 150}
            onChange={(e) => handleChange('maxTokens', Number(e.target.value))}
            className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Temperature</label>
          <input
            type="number" step={0.1} min={0} max={1}
            value={form.temperature ?? 0.7}
            onChange={(e) => handleChange('temperature', Number(e.target.value))}
            className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Button type="submit" loading={saving}>Save Configuration</Button>
        {saved && <span className="text-sm text-green-600 dark:text-green-400">Saved!</span>}
      </div>
    </form>
  );
}
