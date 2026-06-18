import { create } from 'zustand';
import { Session, Message, AgentConfig, ElevenLabsVoice, KnowledgeDoc, DashboardStats, User } from '../types';

interface AdminState {
  token: string | null;
  role: string | null;

  // Sessions
  sessions: Session[];
  totalSessions: number;
  selectedSession: Session | null;
  messages: Message[];

  // Configs
  config: AgentConfig | null;
  configs: AgentConfig[];

  // Analytics
  stats: DashboardStats | null;

  // Voices
  voices: ElevenLabsVoice[];

  // Knowledge base
  knowledgeDocs: KnowledgeDoc[];

  // Users
  users: User[];

  loading: boolean;
  error: string | null;

  // Actions
  setToken: (token: string | null, role?: string | null) => void;
  setSessions: (sessions: Session[], total: number) => void;
  setSelectedSession: (session: Session | null) => void;
  setMessages: (messages: Message[]) => void;
  setConfig: (config: AgentConfig) => void;
  setConfigs: (configs: AgentConfig[]) => void;
  setStats: (stats: DashboardStats) => void;
  setVoices: (voices: ElevenLabsVoice[]) => void;
  setKnowledgeDocs: (docs: KnowledgeDoc[]) => void;
  setUsers: (users: User[]) => void;
  setLoading: (v: boolean) => void;
  setError: (msg: string | null) => void;
}

export const useAdminStore = create<AdminState>((set) => ({
  token: localStorage.getItem('admin_token'),
  role: localStorage.getItem('admin_role'),
  sessions: [],
  totalSessions: 0,
  selectedSession: null,
  messages: [],
  config: null,
  configs: [],
  stats: null,
  voices: [],
  knowledgeDocs: [],
  users: [],
  loading: false,
  error: null,

  setToken: (token, role = null) => {
    if (token) localStorage.setItem('admin_token', token);
    else localStorage.removeItem('admin_token');
    if (role) localStorage.setItem('admin_role', role);
    else localStorage.removeItem('admin_role');
    set({ token, role });
  },
  setSessions: (sessions, total) => set({ sessions, totalSessions: total }),
  setSelectedSession: (session) => set({ selectedSession: session }),
  setMessages: (messages) => set({ messages }),
  setConfig: (config) => set({ config }),
  setConfigs: (configs) => set({ configs }),
  setStats: (stats) => set({ stats }),
  setVoices: (voices) => set({ voices }),
  setKnowledgeDocs: (docs) => set({ knowledgeDocs: docs }),
  setUsers: (users) => set({ users }),
  setLoading: (v) => set({ loading: v }),
  setError: (msg) => set({ error: msg }),
}));
