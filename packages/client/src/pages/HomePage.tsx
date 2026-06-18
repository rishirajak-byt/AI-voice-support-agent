import { VoiceAgent } from '../components/voice/VoiceAgent';

export function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-6 h-[600px] flex flex-col">
        <div className="mb-4">
          <h1 className="text-xl font-semibold text-gray-900">Voice Support Agent</h1>
          <p className="text-sm text-gray-500">Powered by Groq Whisper · Groq Llama 3 · Browser TTS</p>
        </div>
        <div className="flex-1 overflow-hidden">
          <VoiceAgent />
        </div>
      </div>
    </div>
  );
}
