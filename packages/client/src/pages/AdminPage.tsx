import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminStore } from '../store/useAdminStore';
import { api } from '../services/api';
import { Session, AgentConfig } from '../types';
import { SessionList } from '../components/admin/SessionList';
import { SessionDetail } from '../components/admin/SessionDetail';
import { AgentConfigForm } from '../components/admin/AgentConfigForm';
import { ConfigProfiles } from '../components/admin/ConfigProfiles';
import { StatsPanel } from '../components/admin/StatsPanel';
import { KnowledgeBase } from '../components/admin/KnowledgeBase';
import { UserManagement } from '../components/admin/UserManagement';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { Button } from '../components/common/Button';

type ActiveTab = 'sessions' | 'config' | 'profiles' | 'stats' | 'knowledge' | 'users';

export function AdminPage() {
  const navigate = useNavigate();
  const {
    token, role,
    sessions, totalSessions, selectedSession, messages,
    config, configs, stats, voices, knowledgeDocs, users,
    loading, error,
    setToken, setSessions, setSelectedSession, setMessages,
    setConfig, setConfigs, setStats, setVoices, setKnowledgeDocs, setUsers,
    setLoading, setError,
  } = useAdminStore();

  const [tab, setTab] = useState<ActiveTab>('sessions');
  const [darkMode, setDarkMode] = useState(() =>
    document.documentElement.classList.contains('dark'),
  );

  const toggleDark = () => {
    document.documentElement.classList.toggle('dark');
    setDarkMode(d => !d);
  };

  const loadSessions = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const data = await api.getSessions(token);
      setSessions(data.sessions, data.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load sessions');
    } finally {
      setLoading(false);
    }
  }, [token, setLoading, setSessions, setError]);

  const loadConfig = useCallback(async () => {
    if (!token) return;
    try {
      const cfg = await api.getConfig(token);
      setConfig(cfg);
    } catch { /* no config yet */ }
  }, [token, setConfig]);

  const loadConfigs = useCallback(async () => {
    if (!token) return;
    try {
      const data = await api.listConfigs(token);
      setConfigs(data);
    } catch { /* ignore */ }
  }, [token, setConfigs]);

  const loadVoices = useCallback(async () => {
    if (!token || voices.length > 0) return;
    try {
      const v = await api.getVoices(token);
      setVoices(v);
    } catch { /* ElevenLabs key may not be set */ }
  }, [token, voices.length, setVoices]);

  const loadStats = useCallback(async () => {
    if (!token) return;
    try {
      const s = await api.getStats(token);
      setStats(s);
    } catch { /* ignore */ }
  }, [token, setStats]);

  const loadKnowledge = useCallback(async () => {
    if (!token) return;
    try {
      const docs = await api.getKnowledgeDocs(token);
      setKnowledgeDocs(docs);
    } catch { /* ignore */ }
  }, [token, setKnowledgeDocs]);

  const loadUsers = useCallback(async () => {
    if (!token || role !== 'admin') return;
    try {
      const u = await api.listUsers(token);
      setUsers(u);
    } catch { /* ignore */ }
  }, [token, role, setUsers]);

  useEffect(() => {
    if (!token) { navigate('/login'); return; }
    loadSessions();
    loadConfig();
    loadConfigs();
    loadVoices();
    loadStats();
    loadKnowledge();
    loadUsers();
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  // Reload stats when switching to stats tab
  useEffect(() => {
    if (tab === 'stats' && token) loadStats();
  }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSelectSession = async (session: Session) => {
    setSelectedSession(session);
    if (!token) return;
    try {
      const data = await api.getSession(token, session.sessionId);
      setMessages(data.messages);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load messages');
    }
  };

  const handleSaveConfig = async (data: Partial<AgentConfig>) => {
    if (!token) return;
    const updated = await api.updateConfig(token, data ?? {});
    setConfig(updated);
  };

  const handleLogout = async () => {
    await api.logout().catch(() => null);
    setToken(null);
    navigate('/login');
  };

  const TABS: { key: ActiveTab; label: string }[] = [
    { key: 'sessions', label: 'Sessions' },
    { key: 'config', label: 'Agent Config' },
    { key: 'profiles', label: 'Profiles' },
    { key: 'knowledge', label: 'Knowledge' },
    { key: 'stats', label: 'Analytics' },
    ...(role === 'admin' ? [{ key: 'users' as ActiveTab, label: 'Users' }] : []),
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Top nav */}
      <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Admin Dashboard</h1>
          <p className="text-xs text-gray-500 dark:text-gray-400">{totalSessions} total sessions</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={toggleDark}
            className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700"
            title="Toggle dark mode"
          >
            {darkMode ? '☀️' : '🌙'}
          </button>
          <Button variant="ghost" size="sm" onClick={() => navigate('/')}>Live Agent</Button>
          <Button variant="secondary" size="sm" onClick={handleLogout}>Logout</Button>
        </div>
      </header>

      {/* Tabs */}
      <div className="border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-6 overflow-x-auto">
        <div className="flex">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`mr-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                tab === t.key
                  ? 'border-blue-600 text-blue-600 dark:text-blue-400 dark:border-blue-400'
                  : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="mx-6 mt-4 rounded-lg bg-red-50 dark:bg-red-900/30 px-4 py-2 text-sm text-red-700 dark:text-red-300 flex justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-red-400 hover:text-red-600">✕</button>
        </div>
      )}

      {/* Sessions tab */}
      {tab === 'sessions' && (
        <div className="flex h-[calc(100vh-120px)]">
          <aside className="w-72 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 overflow-y-auto">
            {loading ? (
              <div className="flex justify-center p-8"><LoadingSpinner size="sm" /></div>
            ) : (
              <SessionList sessions={sessions} selectedId={selectedSession?.sessionId ?? null} onSelect={handleSelectSession} />
            )}
          </aside>
          <main className="flex-1 overflow-hidden">
            {selectedSession ? (
              <SessionDetail sessionId={selectedSession.sessionId} messages={messages} />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-gray-400 dark:text-gray-500">
                Select a session to view the transcript.
              </div>
            )}
          </main>
        </div>
      )}

      {/* Active Config tab */}
      {tab === 'config' && (
        <div className="max-w-2xl mx-auto mt-6 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
          {config ? (
            <AgentConfigForm config={config} voices={voices} onSave={handleSaveConfig} />
          ) : (
            <div className="flex justify-center p-8"><LoadingSpinner size="sm" label="Loading config…" /></div>
          )}
        </div>
      )}

      {/* Profiles tab */}
      {tab === 'profiles' && (
        <div className="max-w-2xl mx-auto mt-6 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
          <ConfigProfiles
            configs={configs}
            voices={voices}
            onActivate={async (id) => {
              if (!token) return;
              const updated = await api.activateConfig(token, id);
              setConfig(updated);
              await loadConfigs();
            }}
            onUpdate={async (id, data) => {
              if (!token) return;
              await api.updateConfigById(token, id, data);
              await loadConfigs();
              await loadConfig();
            }}
            onDelete={async (id) => {
              if (!token) return;
              await api.deleteConfig(token, id);
              await loadConfigs();
            }}
            onCreate={async (data) => {
              if (!token) return;
              await api.createConfig(token, data);
              await loadConfigs();
            }}
          />
        </div>
      )}

      {/* Knowledge tab */}
      {tab === 'knowledge' && (
        <div className="max-w-2xl mx-auto mt-6 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
          <KnowledgeBase
            docs={knowledgeDocs}
            onUpload={async (file) => {
              if (!token) return;
              await api.uploadKnowledgeDoc(token, file);
              await loadKnowledge();
            }}
            onDelete={async (docId) => {
              if (!token) return;
              await api.deleteKnowledgeDoc(token, docId);
              await loadKnowledge();
            }}
          />
        </div>
      )}

      {/* Analytics tab */}
      {tab === 'stats' && (
        <div className="max-w-2xl mx-auto mt-6 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
          {stats ? <StatsPanel stats={stats} /> : <div className="flex justify-center p-8"><LoadingSpinner size="sm" /></div>}
        </div>
      )}

      {/* Users tab */}
      {tab === 'users' && role === 'admin' && (
        <div className="max-w-2xl mx-auto mt-6 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
          <UserManagement
            users={users}
            onRegister={async (email, password, userRole) => {
              if (!token) return;
              await api.register(token, email, password, userRole);
              await loadUsers();
            }}
          />
        </div>
      )}
    </div>
  );
}
